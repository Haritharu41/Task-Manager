package main

import (
	"log"
	"net/http"
)

func main() {
	db, err := connectDB()
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	log.Println("Go service on :8081")
	log.Fatal(http.ListenAndServe(":8081", newRouter(db)))
}
