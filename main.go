package main

import (
	"embed"
	"fmt"
	"log"
	"net/http"
	"os"
)

//go:embed index.html style.css script.js GoogleSans-Regular.ttf "General Wallpaper.jpg"
var staticFiles embed.FS

func main() {
	port := "8080"
	if envPort := os.Getenv("PORT"); envPort != "" {
		port = envPort
	}

	// Serve the embedded files
	http.Handle("/", http.FileServer(http.FS(staticFiles)))

	fmt.Printf("Starting Screensaver Server on http://0.0.0.0:%s\n", port)
	
	// Start the server
	err := http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Fatal(err)
	}
}
