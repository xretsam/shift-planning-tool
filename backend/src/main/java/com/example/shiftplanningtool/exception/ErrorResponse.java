package com.example.shiftplanningtool.exception;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.Map;

@Getter
@Builder
public class ErrorResponse {
    private final LocalDateTime timestamp;
    private final Integer status;
    private final String error;
    private final String message;
    private final ErrorCode errorCode;
    private final String path;
    private final Map<String, String> validationErrors;
}