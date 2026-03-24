package com.example.shiftplanningtool.exception.domain;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;

public class EntityNotFoundException extends ApplicationException {

    public EntityNotFoundException(String entity, String field, Object value) {
        super(
                "%s not found with %s: %s".formatted(entity, field, value),
                ErrorCode.ENTITY_NOT_FOUND
        );
    }
}