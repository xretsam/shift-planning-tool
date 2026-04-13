package com.example.shiftplanningtool.exception;

import lombok.Getter;

@Getter
public class ApplicationException extends RuntimeException {

    private final ErrorCode errorCode;

    public ApplicationException(ErrorCode errorCode) {
        super(errorCode.getDefaultMessage());
        this.errorCode = errorCode;
    }

    public ApplicationException(String message, ErrorCode errorCode) {
        super(message != null ? message : errorCode.getDefaultMessage());
        this.errorCode = errorCode;
    }

    public ApplicationException(ErrorCode errorCode, Throwable cause) {
        super(errorCode.getDefaultMessage(), cause);
        this.errorCode = errorCode;
    }

    public ApplicationException(String message, ErrorCode errorCode, Throwable cause) {
        super(message != null ? message : errorCode.getDefaultMessage(), cause);
        this.errorCode = errorCode;
    }

    public static ApplicationException of(ErrorCode errorCode) {
        return new ApplicationException(errorCode);
    }

    public static ApplicationException of(ErrorCode errorCode, String message) {
        return new ApplicationException(message, errorCode);
    }

    public static ApplicationException entityNotFound(String entity, String field, Object value) {
        return new ApplicationException(
                "%s not found with %s: %s".formatted(entity, field, value),
                ErrorCode.ENTITY_NOT_FOUND
        );
    }

    public static ApplicationException duplicateEntity(String entity, String field, Object value) {
        return new ApplicationException(
                "%s already exists with %s: %s".formatted(entity, field, value),
                ErrorCode.DUPLICATE_ENTITY
        );
    }

    public static ApplicationException permissionDenied(String permission) {
        return new ApplicationException(
                "Missing required permission: " + permission,
                ErrorCode.PERMISSION_DENIED
        );
    }
}