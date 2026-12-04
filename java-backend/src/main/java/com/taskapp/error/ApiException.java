package com.taskapp.error;

import java.util.List;

public class ApiException extends RuntimeException {

    private final int status;

    public ApiException(int status, String message) {
        super(message);
        this.status = status;
    }

    public int getStatus() {
        return status;
    }

    // 400 with all validation messages in one sentence
    public static ApiException badRequest(List<String> errors) {
        return new ApiException(400, String.join("; ", errors));
    }
}