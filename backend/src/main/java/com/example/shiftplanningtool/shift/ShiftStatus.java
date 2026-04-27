package com.example.shiftplanningtool.shift;

public enum ShiftStatus {
    DRAFT,
    OPEN,
    FILLED,
    CANCELLED;

    public boolean isTerminal() {
        return this == CANCELLED;
    }

    public boolean canAcceptAssignments() {
        return this == OPEN;
    }
}