package com.example.shiftplanningtool.exception.security;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;

public class AccessDeniedAppException extends ApplicationException {

    public AccessDeniedAppException(String message) {
        super(message, ErrorCode.ACCESS_DENIED);
    }
}