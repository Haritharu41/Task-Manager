package main

import (
	"database/sql"
	"log"
	"net/http"
	"os"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	go_ora "github.com/sijms/go-ora/v2"
)

// read an environment variable, or use a default
func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func connectDB() (*sql.DB, error) {
	port, err := strconv.Atoi(getEnv("DB_PORT", "1521"))
	if err != nil {
		return nil, err
	}
	url := go_ora.BuildUrl(
		getEnv("DB_HOST", "localhost"),
		port,
		getEnv("DB_SERVICE", "FREEPDB1"),
		getEnv("DB_USER", "taskapp"),
		getEnv("DB_PASSWORD", "taskapp123"),
		nil,
	)
	db, err := sql.Open("oracle", url) // does not connect yet
	if err != nil {
		return nil, err
	}
	if err := db.Ping(); err != nil { // this really connects
		return nil, err
	}
	return db, nil
}

func main() {
	db, err := connectDB()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	r := chi.NewRouter()        // like routes/web.php
	r.Use(middleware.Logger)    // logs every request
	r.Use(middleware.Recoverer) // a panic becomes a 500 instead of stopping the server

	r.Get("/db/tasks", listTasks(db))
	r.Post("/db/tasks", createTask(db))
	r.Get("/db/tasks/{id}", getTask(db))
	r.Put("/db/tasks/{id}", updateTask(db))
	r.Delete("/db/tasks/{id}", deleteTask(db))

	log.Println("Go service on :8081")
	log.Fatal(http.ListenAndServe(":8081", r))
}
