package main

import (
	"database/sql"
	"strconv"

	go_ora "github.com/sijms/go-ora/v2"
)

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
