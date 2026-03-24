package com.example.shiftplanningtool.exception.role;

import com.example.shiftplanningtool.exception.validation.ValidationException;

public class InvalidRoleLevelException extends ValidationException {

    public InvalidRoleLevelException(String message) {
        super(message);
    }
}