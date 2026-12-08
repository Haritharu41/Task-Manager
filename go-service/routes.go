package main

import (
	"database/sql"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

func newRouter(db *sql.DB) http.Handler {
	store := NewTaskStore(db)

	r := chi.NewRouter()
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)

	r.Route("/db", func(r chi.Router) { // everything inside starts with /db
		r.Get("/stats", getStats(store)) // GET /db/stats

		r.Route("/tasks", func(r chi.Router) { // everything inside starts with /db/tasks
			r.Get("/", listTasks(store))   // GET  /db/tasks
			r.Post("/", createTask(store)) // POST /db/tasks

			r.Route("/{id}", func(r chi.Router) { // everything inside starts with /db/tasks/{id}
				r.Get("/", getTask(store))               // GET    /db/tasks/{id}
				r.Put("/", updateTask(store))            // PUT    /db/tasks/{id}
				r.Delete("/", deleteTask(store))         // DELETE /db/tasks/{id}
				r.Patch("/status", changeStatus(store))  // PATCH  /db/tasks/{id}/status
			})
		})
	})

	return r
}