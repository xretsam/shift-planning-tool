package com.example.shiftplanningtool.shift.assignment.event;

public record ShiftAssignmentDeclinedEvent(
        Long assignmentId,
        Long shiftId,
        Long assignedUserId
) {
}