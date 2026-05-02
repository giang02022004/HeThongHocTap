package com.creativequiz.security;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import java.util.Map;
import java.io.PrintWriter;
import java.io.StringWriter;

@ControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<?> handleAccessDeniedException(org.springframework.security.access.AccessDeniedException ex) {
        return ResponseEntity.status(403).body(Map.of(
            "timestamp", System.currentTimeMillis(),
            "status", 403,
            "error", "Forbidden",
            "message", "Bạn không có quyền truy cập vào tài nguyên này."
        ));
    }

    @ExceptionHandler(Throwable.class)
    public ResponseEntity<?> handleAllExceptions(Throwable ex) {
        ex.printStackTrace();
        StringWriter sw = new StringWriter();
        ex.printStackTrace(new PrintWriter(sw));
        String stackTrace = sw.toString();

        return ResponseEntity.status(500).body(Map.of(
            "timestamp", System.currentTimeMillis(),
            "status", 500,
            "error_type", ex.getClass().getName(),
            "error_message", ex.getMessage() != null ? ex.getMessage() : "No message",
            "stack_trace", stackTrace
        ));
    }
}
