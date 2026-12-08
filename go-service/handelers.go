package main

import (
	"net/http"
	"strings"
)

// Handlers only deal with HTTP: read the request, call the store, write the answer.

// GET /db/tasks
func listTasks(store *TaskStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		q := strings.TrimSpace(r.URL.Query().Get("q"))
		tasks, err := store.List(r.Context(), q) // r.Context() cancels the query if the client leaves
		if err != nil {
			handleError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, tasks)
	}
}

// POST /db/tasks
func createTask(store *TaskStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var in Task
		if !decodeJSON(w, r, &in) {
			return
		}
		task, err := store.Create(r.Context(), in)
		if err != nil {
			handleError(w, err)
			return
		}
		writeJSON(w, http.StatusCreated, task)
	}
}

// GET /db/tasks/{id}
func getTask(store *TaskStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := parseID(w, r)
		if !ok {
			return
		}
		task, err := store.Get(r.Context(), id)
		if err != nil {
			handleError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, task)
	}
}

// PUT /db/tasks/{id}
func updateTask(store *TaskStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := parseID(w, r)
		if !ok {
			return
		}
		var in Task
		if !decodeJSON(w, r, &in) {
			return
		}
		task, err := store.Update(r.Context(), id, in)
		if err != nil {
			handleError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, task)
	}
}

// PATCH /db/tasks/{id}/status   body: {"status":"DONE"}
func changeStatus(store *TaskStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := parseID(w, r)
		if !ok {
			return
		}
		var in StatusUpdate
		if !decodeJSON(w, r, &in) {
			return
		}
		// Go has no business rules: an invalid status is stopped by the CHECK constraint in Oracle.
		// Java checks it first, so a user normally never reaches that point.
		if err := store.ChangeStatus(r.Context(), id, in.Status); err != nil {
			handleError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"id": id, "status": in.Status})
	}
}

// DELETE /db/tasks/{id}
func deleteTask(store *TaskStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, ok := parseID(w, r)
		if !ok {
			return
		}
		if err := store.Delete(r.Context(), id); err != nil {
			handleError(w, err)
			return
		}
		w.WriteHeader(http.StatusNoContent) // 204, no body
	}
}

// GET /db/stats
func getStats(store *TaskStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		stats, err := store.Stats(r.Context())
		if err != nil {
			handleError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, stats)
	}
}
