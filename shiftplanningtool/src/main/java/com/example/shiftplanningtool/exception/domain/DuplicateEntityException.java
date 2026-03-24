package com.example.shiftplanningtool.exception.domain;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;

public class DuplicateEntityException extends ApplicationException {

    public DuplicateEntityException(String entity, String field, Object value) {
        super(
                "%s already exists with %s: %s".formatted(entity, field, value),
                ErrorCode.DUPLICATE_ENTITY
        );
    }
}