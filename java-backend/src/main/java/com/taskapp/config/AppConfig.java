package com.taskapp.config;

// A record is a short class: fields, constructor, getters and equals in one line.
public record AppConfig(int httpPort, String goHost, int goPort) {

    // BEST PRACTICE: settings come from environment variables, with defaults for local work.
    // In Docker Compose (Task 7) GO_HOST will be the Go service name, not localhost.
    public static AppConfig fromEnv() {
        return new AppConfig(
                Integer.parseInt(env("HTTP_PORT", "8080")),
                env("GO_HOST", "localhost"),
                Integer.parseInt(env("GO_PORT", "8081")));
    }

    private static String env(String key, String fallback) {
        String value = System.getenv(key);
        return (value == null || value.isBlank()) ? fallback : value;
    }
}