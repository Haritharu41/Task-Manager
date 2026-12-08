package main

type Subtask struct {
	ID     int    `json:"id"`
	Title  string `json:"title"`
	IsDone bool   `json:"isDone"`
}

type Task struct {
	ID          int       `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Status      string    `json:"status"`
	Assignee    string    `json:"assignee"`
	Subtasks    []Subtask `json:"subtasks"`
}

type StatusUpdate struct {
	Status string `json:"status"`
}

type Stats struct {
	ByStatus   map[string]int `json:"byStatus"`
	ByAssignee map[string]int `json:"byAssignee"`
}

const (
	StatusTodo       = "TODO"
	StatusInProgress = "IN_PROGRESS"
	StatusDone       = "DONE"
)

var allStatuses = []string{StatusTodo, StatusInProgress, StatusDone}
