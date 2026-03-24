package com.example.shiftplanningtool.security.permission;

public enum Permission {
    USER_VIEW,
    USER_CREATE,
    USER_EDIT,
    USER_ACTIVATE,
    USER_DEACTIVATE,

    ROLE_VIEW,
    ROLE_ASSIGN,
    ROLE_CREATE,
    ROLE_EDIT,
    ROLE_DELETE,

    DEPARTMENT_VIEW,
    DEPARTMENT_EDIT,
    DEPARTMENT_ASSIGN_MANAGER,

    SHIFT_VIEW,
    SHIFT_ASSIGN,
    SHIFT_EDIT,

    AUDIT_LOG_VIEW,
    SYSTEM_ADMIN
}