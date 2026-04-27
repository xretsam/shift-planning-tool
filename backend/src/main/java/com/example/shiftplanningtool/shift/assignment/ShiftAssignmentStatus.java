package com.example.shiftplanningtool.shift.assignment;

public enum ShiftAssignmentStatus {
    ASSIGNED,
    DECLINED,
    CANCELLED;

    public boolean isActive() {
        return this == ASSIGNED;
    }
}