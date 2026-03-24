package com.example.shiftplanningtool.exception.security;

import com.example.shiftplanningtool.exception.ErrorCode;

public class PermissionDeniedException extends AccessDeniedAppException {

    public PermissionDeniedException(String permission) {
        super("Missing required permission: " + permission);
    }
}