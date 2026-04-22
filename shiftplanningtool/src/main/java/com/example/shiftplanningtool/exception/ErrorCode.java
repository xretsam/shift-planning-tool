package com.example.shiftplanningtool.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public enum ErrorCode {

    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected internal error"),

    ENTITY_NOT_FOUND(HttpStatus.NOT_FOUND, "Entity not found"),
    DUPLICATE_ENTITY(HttpStatus.CONFLICT, "Entity already exists"),

    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Validation failed"),
    INVALID_ROLE_CONFIGURATION(HttpStatus.BAD_REQUEST, "Invalid role configuration"),
    INVALID_ROLE_LEVEL(HttpStatus.BAD_REQUEST, "Invalid role level"),

    ACCESS_DENIED(HttpStatus.FORBIDDEN, "Access denied"),
    PERMISSION_DENIED(HttpStatus.FORBIDDEN, "Permission denied"),

    ROLE_ASSIGNMENT_DENIED(HttpStatus.FORBIDDEN, "Role assignment denied"),
    ROLE_EDIT_DENIED(HttpStatus.FORBIDDEN, "Role edit denied"),
    ROLE_DELETE_DENIED(HttpStatus.FORBIDDEN, "Role delete denied"),

    SHIFT_MODIFICATION_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "Shift modification is not allowed"),
    SHIFT_ALREADY_STARTED(HttpStatus.BAD_REQUEST, "Shift has already started"),
    SHIFT_NOT_OPEN(HttpStatus.BAD_REQUEST, "Shift is not open for assignments"),
    SHIFT_CAPACITY_EXCEEDED(HttpStatus.CONFLICT, "Shift capacity is already reached"),
    SHIFT_ALREADY_CANCELLED(HttpStatus.BAD_REQUEST, "Shift is already cancelled"),

    SHIFT_ASSIGNMENT_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "Shift assignment is not allowed"),
    SHIFT_ASSIGNMENT_ALREADY_EXISTS(HttpStatus.CONFLICT, "User is already assigned to this shift"),
    SHIFT_ASSIGNMENT_OVERLAP(HttpStatus.CONFLICT, "User already has overlapping shift assignment"),
    SHIFT_ASSIGNMENT_ALREADY_PROCESSED(HttpStatus.BAD_REQUEST, "Shift assignment has already been processed"),

    CONTRACT_NOT_ACTIVE(HttpStatus.BAD_REQUEST, "User has no active contract for this date"),
    USER_INACTIVE(HttpStatus.BAD_REQUEST, "User is not active"),
    USER_DEPARTMENT_MISMATCH(HttpStatus.BAD_REQUEST, "User belongs to another department"),

    INVALID_EXTERNAL_IDENTITY(HttpStatus.BAD_REQUEST, "Invalid external identity"),
    USER_NOT_PROVISIONED(HttpStatus.BAD_REQUEST, "User is not provisioned"),
    EXTERNAL_IDENTITY_CONFLICT(HttpStatus.CONFLICT, "External identity conflict"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "Unauthenticated"),
    IDENTITY_PROVISIONING_FAILED(HttpStatus.CONFLICT, "Identity provisioning failed");

    private final HttpStatus httpStatus;
    private final String defaultMessage;

    ErrorCode(HttpStatus httpStatus, String defaultMessage) {
        this.httpStatus = httpStatus;
        this.defaultMessage = defaultMessage;
    }
}