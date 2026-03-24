package com.example.shiftplanningtool.exception.role;

import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.exception.security.AccessDeniedAppException;

public class RoleAssignmentException extends AccessDeniedAppException {

    public RoleAssignmentException(String message) {
        super(message);
    }
}