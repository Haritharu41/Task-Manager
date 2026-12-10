package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
)

// TaskStore holds all the SQL. Handlers call it and never write SQL themselves.
type TaskStore struct {
	db *sql.DB
}

func NewTaskStore(db *sql.DB) *TaskStore {
	return &TaskStore{db: db}
}

// ---------- reading ----------

// both *sql.Row and *sql.Rows have this method, so one function can scan either
type scanner interface {
	Scan(dest ...any) error
}

// the column order here must match the order in scanTask.
// It is a fixed text written in this file, never user input.
const taskColumns = `id, title, description, status, assignee`

func scanTask(s scanner) (Task, error) {
	var t Task
	var description, assignee sql.NullString // these columns can be NULL
	if err := s.Scan(&t.ID, &t.Title, &description, &t.Status, &assignee); err != nil {
		return Task{}, err
	}
	t.Description = description.String // "" when the database value is NULL
	t.Assignee = assignee.String
	t.Subtasks = []Subtask{} // [] in the JSON, not null
	return t, nil
}

// List returns all tasks, newest first, each with its subtasks.
func (s *TaskStore) List(ctx context.Context, q string) ([]Task, error) {
	query := `SELECT ` + taskColumns + ` FROM tasks`
	args := []interface{}{}

	if q != "" {
		query += ` WHERE UPPER(title) LIKE '%' || UPPER(:1) || '%'
			OR UPPER(NVL(description, '')) LIKE '%' || UPPER(:1) || '%'
			OR UPPER(status) LIKE '%' || UPPER(:1) || '%'
			OR UPPER(NVL(assignee, '')) LIKE '%' || UPPER(:1) || '%'
			OR EXISTS (
				SELECT 1 FROM subtasks
				WHERE subtasks.task_id = tasks.id
				AND UPPER(title) LIKE '%' || UPPER(:1) || '%'
			)`
		args = append(args, q)
	}
	query += ` ORDER BY created_at DESC, id DESC`

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, fmt.Errorf("list tasks: %w", err)
	}
	defer rows.Close()

	tasks := []Task{}
	for rows.Next() {
		t, err := scanTask(rows)
		if err != nil {
			return nil, fmt.Errorf("scan task: %w", err)
		}
		tasks = append(tasks, t)
	}
	if err := rows.Err(); err != nil { // the loop may have stopped because of an error
		return nil, fmt.Errorf("list tasks: %w", err)
	}

	// one more query loads ALL subtasks, then we group them in memory (no N+1)
	subtasks, err := s.loadSubtasks(ctx, "")
	if err != nil {
		return nil, err
	}
	for i := range tasks {
		if subs, ok := subtasks[tasks[i].ID]; ok {
			tasks[i].Subtasks = subs
		}
	}
	return tasks, nil
}

// Get returns one task with its subtasks, or ErrNotFound.
func (s *TaskStore) Get(ctx context.Context, id int) (Task, error) {
	row := s.db.QueryRowContext(ctx, `SELECT `+taskColumns+` FROM tasks WHERE id = :1`, id)
	t, err := scanTask(row)
	if errors.Is(err, sql.ErrNoRows) {
		return Task{}, ErrNotFound
	}
	if err != nil {
		return Task{}, fmt.Errorf("get task %d: %w", id, err)
	}

	subtasks, err := s.loadSubtasks(ctx, `WHERE task_id = :1`, id)
	if err != nil {
		return Task{}, err
	}
	if subs, ok := subtasks[id]; ok {
		t.Subtasks = subs
	}
	return t, nil
}

// loadSubtasks runs the subtask query and groups the rows by task id.
// `where` is a fixed text written in this file, never user input.
func (s *TaskStore) loadSubtasks(ctx context.Context, where string, args ...any) (map[int][]Subtask, error) {
	rows, err := s.db.QueryContext(ctx,
		`SELECT id, task_id, title, is_done FROM subtasks `+where+` ORDER BY id`, args...)
	if err != nil {
		return nil, fmt.Errorf("load subtasks: %w", err)
	}
	defer rows.Close()

	result := map[int][]Subtask{}
	for rows.Next() {
		var sub Subtask
		var taskID, done int // Oracle stores is_done as 0 or 1
		if err := rows.Scan(&sub.ID, &taskID, &sub.Title, &done); err != nil {
			return nil, fmt.Errorf("scan subtask: %w", err)
		}
		sub.IsDone = done == 1
		result[taskID] = append(result[taskID], sub)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("load subtasks: %w", err)
	}
	return result, nil
}

// ---------- writing ----------

// inTx runs fn inside a transaction: Commit when fn succeeds, Rollback when it fails.
// It is the Go version of DB::transaction(function () { ... }).
func (s *TaskStore) inTx(ctx context.Context, fn func(tx *sql.Tx) error) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback() // does nothing after a successful Commit

	if err := fn(tx); err != nil {
		return err
	}
	return tx.Commit()
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

func insertSubtasks(ctx context.Context, tx *sql.Tx, taskID int, subtasks []Subtask) error {
	for _, sub := range subtasks {
		_, err := tx.ExecContext(ctx,
			`INSERT INTO subtasks (task_id, title, is_done) VALUES (:1, :2, :3)`,
			taskID, sub.Title, boolToInt(sub.IsDone))
		if err != nil {
			return err
		}
	}
	return nil
}

// Create inserts a task and its subtasks in one transaction.
func (s *TaskStore) Create(ctx context.Context, in Task) (Task, error) {
	if in.Status == "" {
		in.Status = StatusTodo
	}

	err := s.inTx(ctx, func(tx *sql.Tx) error {
		var id int
		// RETURNING ... INTO gives back the generated id
		_, err := tx.ExecContext(ctx,
			`INSERT INTO tasks (title, description, status, assignee)
			 VALUES (:1, :2, :3, :4) RETURNING id INTO :5`,
			in.Title, in.Description, in.Status, in.Assignee, sql.Out{Dest: &id})
		if err != nil {
			return err
		}
		in.ID = id
		return insertSubtasks(ctx, tx, id, in.Subtasks)
	})
	if err != nil {
		return Task{}, fmt.Errorf("create task: %w", err)
	}
	return in, nil
}

// Update changes a task and replaces its subtasks in one transaction.
func (s *TaskStore) Update(ctx context.Context, id int, in Task) (Task, error) {
	if in.Status == "" {
		in.Status = StatusTodo
	}

	err := s.inTx(ctx, func(tx *sql.Tx) error {
		res, err := tx.ExecContext(ctx,
			`UPDATE tasks SET title = :1, description = :2, status = :3, assignee = :4 WHERE id = :5`,
			in.Title, in.Description, in.Status, in.Assignee, id)
		if err != nil {
			return err
		}
		n, err := res.RowsAffected()
		if err != nil {
			return err
		}
		if n == 0 {
			return ErrNotFound
		}

		// replace the subtasks: delete the old ones, insert the new ones
		if _, err := tx.ExecContext(ctx, `DELETE FROM subtasks WHERE task_id = :1`, id); err != nil {
			return err
		}
		return insertSubtasks(ctx, tx, id, in.Subtasks)
	})
	if err != nil {
		return Task{}, fmt.Errorf("update task %d: %w", id, err)
	}
	in.ID = id
	return in, nil
}

// ChangeStatus updates only the status.
func (s *TaskStore) ChangeStatus(ctx context.Context, id int, status string) error {
	res, err := s.db.ExecContext(ctx, `UPDATE tasks SET status = :1 WHERE id = :2`, status, id)
	if err != nil {
		return fmt.Errorf("change status of task %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return ErrNotFound
	}
	return nil
}

// Delete removes a task and its subtasks in one transaction.
func (s *TaskStore) Delete(ctx context.Context, id int) error {
	err := s.inTx(ctx, func(tx *sql.Tx) error {
		// subtasks first, because they reference the task
		if _, err := tx.ExecContext(ctx, `DELETE FROM subtasks WHERE task_id = :1`, id); err != nil {
			return err
		}
		res, err := tx.ExecContext(ctx, `DELETE FROM tasks WHERE id = :1`, id)
		if err != nil {
			return err
		}
		n, err := res.RowsAffected()
		if err != nil {
			return err
		}
		if n == 0 {
			return ErrNotFound
		}
		return nil
	})
	if err != nil {
		return fmt.Errorf("delete task %d: %w", id, err)
	}
	return nil
}

// ---------- report ----------

// Stats returns the number of tasks per status and per assignee.
func (s *TaskStore) Stats(ctx context.Context) (Stats, error) {
	byStatus, err := s.countBy(ctx, `SELECT status, COUNT(*) FROM tasks GROUP BY status`)
	if err != nil {
		return Stats{}, err
	}
	// make sure every status is in the result, even with a count of 0
	for _, status := range allStatuses {
		if _, found := byStatus[status]; !found {
			byStatus[status] = 0
		}
	}

	byAssignee, err := s.countBy(ctx, `SELECT COALESCE(assignee, 'unassigned'), COUNT(*)
	                                   FROM tasks GROUP BY COALESCE(assignee, 'unassigned')`)
	if err != nil {
		return Stats{}, err
	}
	return Stats{ByStatus: byStatus, ByAssignee: byAssignee}, nil
}

// countBy runs a query that returns (key, count) rows and puts them in a map.
func (s *TaskStore) countBy(ctx context.Context, query string) (map[string]int, error) {
	rows, err := s.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("stats: %w", err)
	}
	defer rows.Close()

	result := map[string]int{}
	for rows.Next() {
		var key string
		var count int
		if err := rows.Scan(&key, &count); err != nil {
			return nil, fmt.Errorf("stats: %w", err)
		}
		result[key] = count
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("stats: %w", err)
	}
	return result, nil
}
