package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"strconv"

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

	// test query against both tables
	var tasks, subtasks int
	if err := db.QueryRow("SELECT COUNT(*) FROM tasks").Scan(&tasks); err != nil {
		log.Fatal(err)
	}
	if err := db.QueryRow("SELECT COUNT(*) FROM subtasks").Scan(&subtasks); err != nil {
		log.Fatal(err)
	}
	fmt.Println("connected. tasks:", tasks, "subtasks:", subtasks)
}