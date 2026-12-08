package main

import (
	"errors"
	"log"
	"net/http"
)

// ErrNotFound is returned by the store when a row does not exist.
var ErrNotFound = errors.New("not found")

// handleError turns any error into the right HTTP answer, like Laravel's exception Handler.
func handleError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, ErrNotFound):
		writeError(w, http.StatusNotFound, "task not found")
	default:
		// BEST PRACTICE: the real error goes to the log, the client gets a generic message.
		log.Println("error:", err)
		writeError(w, http.StatusInternalServerError, "internal server error")
	}
}
