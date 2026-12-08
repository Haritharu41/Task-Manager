package main

import (
	"database/sql"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

// newRouter builds the router: the middleware and all the routes (like routes/api.php).
func newRouter(db *sql.DB) http.Handler {
	store := NewTaskStore(db)

	r := chi.NewRouter()
	r.Use(middleware.Logger)    // logs every request
	r.Use(middleware.Recoverer) // a panic becomes a 500 instead of stopping the server

	r.Get("/db/tasks", listTasks(store))
	r.Post("/db/tasks", createTask(store))
	r.Get("/db/tasks/{id}", getTask(store))
	r.Put("/db/tasks/{id}", updateTask(store))
	r.Delete("/db/tasks/{id}", deleteTask(store))
	r.Patch("/db/tasks/{id}/status", changeStatus(store))
	r.Get("/db/stats", getStats(store))

	return r
}
