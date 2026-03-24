package com.example.shiftplanningtool.exception.role;

import com.example.shiftplanningtool.exception.security.AccessDeniedAppException;

public class RoleEditException extends AccessDeniedAppException {

    public RoleEditException(String message) {
        super(message);
    }
}