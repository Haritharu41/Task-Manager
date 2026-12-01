package main

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
)

// send JSON, like response()->json()
func writeJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

// load the subtasks of one task
func getSubtasks(db *sql.DB, taskID int) []Subtask {
	subs := []Subtask{} // empty list, so JSON is [] and not null
	rows, err := db.Query(`SELECT id, title, is_done FROM subtasks WHERE task_id = :1 ORDER BY id`, taskID)
	if err != nil {
		return subs
	}
	defer rows.Close()
	for rows.Next() {
		var s Subtask
		var done int // Oracle stores 0 or 1
		if err := rows.Scan(&s.ID, &s.Title, &done); err == nil {
			s.IsDone = done == 1
			subs = append(subs, s)
		}
	}
	return subs
}

// GET /db/tasks
func listTasks(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rows, err := db.Query(`SELECT id, title, COALESCE(description,''), status, COALESCE(assignee,'')
		                       FROM tasks ORDER BY id`)
		if err != nil {
			writeError(w, http.StatusInternalServerError, err.Error())
			return
		}
		defer rows.Close()

		tasks := []Task{}
		for rows.Next() {
			var t Task
			if err := rows.Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Assignee); err != nil {
				writeError(w, http.StatusInternalServerError, err.Error())
				return
			}
			tasks = append(tasks, t)
		}
		rows.Close()

		// simple version: one query per task for its subtasks
		for i := range tasks {
			tasks[i].Subtasks = getSubtasks(db, tasks[i].ID)
		}
		writeJSON(w, http.StatusOK, tasks)
	}
}

// POST /db/tasks
func createTask(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var in Task
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON")
			return
		}
		if in.Status == "" {
			in.Status = "TODO"
		}

		tx, err := db.Begin() // like DB::beginTransaction()
		if err != nil {
			writeError(w, http.StatusInternalServerError, err.Error())
			return
		}
		defer tx.Rollback() // does nothing after a successful Commit

		var id int
		// RETURNING ... INTO gives back the generated id
		_, err = tx.Exec(`INSERT INTO tasks (title, description, status, assignee)
		                  VALUES (:1, :2, :3, :4) RETURNING id INTO :5`,
			in.Title, in.Description, in.Status, in.Assignee, sql.Out{Dest: &id})
		if err != nil {
			writeError(w, http.StatusInternalServerError, err.Error())
			return
		}

		for _, s := range in.Subtasks {
			_, err = tx.Exec(`INSERT INTO subtasks (task_id, title, is_done) VALUES (:1, :2, :3)`,
				id, s.Title, boolToInt(s.IsDone))
			if err != nil {
				writeError(w, http.StatusInternalServerError, err.Error())
				return
			}
		}

		if err := tx.Commit(); err != nil { // like DB::commit()
			writeError(w, http.StatusInternalServerError, err.Error())
			return
		}

		in.ID = id
		writeJSON(w, http.StatusCreated, in)
	}
}

// read {id} from the URL. Writes a 400 and returns false when it is not a number
func parseID(w http.ResponseWriter, r *http.Request) (int, bool) {
	id, err := strconv.Atoi(chi.URLParam(r, "id"))
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid id")
		return 0, false
	}
	return id, true
}

// GET /db/tasks/{id}
func getTask(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := parseID(w, r)
		if !ok {
			return
		}

		var t Task
		err := db.QueryRow(`SELECT id, title, COALESCE(description,''), status, COALESCE(assignee,'')
		                    FROM tasks WHERE id = :1`, id).
			Scan(&t.ID, &t.Title, &t.Description, &t.Status, &t.Assignee)
		if err == sql.ErrNoRows { // like findOrFail -> 404
			writeError(w, http.StatusNotFound, "task not found")
			return
		}
		if err != nil {
			writeError(w, http.StatusInternalServerError, err.Error())
			return
		}

		t.Subtasks = getSubtasks(db, t.ID)
		writeJSON(w, http.StatusOK, t)
	}
}
