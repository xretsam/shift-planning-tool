package com.example.shiftplanningtool.exception.validation;

import com.example.shiftplanningtool.exception.ErrorCode;

public class InvalidRoleConfigurationException extends ValidationException {

    public InvalidRoleConfigurationException(String message) {
        super(message);
    }
}