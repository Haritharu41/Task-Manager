package main

import (
	"database/sql"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

// newRouter builds the router: the middleware and all the routes.
// It is the Go version of routes/api.php.
func newRouter(db *sql.DB) http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.Logger)    // logs every request
	r.Use(middleware.Recoverer) // a panic becomes a 500 instead of stopping the server

	r.Get("/db/tasks", listTasks(db))
	r.Post("/db/tasks", createTask(db))
	r.Get("/db/tasks/{id}", getTask(db))
	r.Put("/db/tasks/{id}", updateTask(db))
	r.Delete("/db/tasks/{id}", deleteTask(db))
	return r
}