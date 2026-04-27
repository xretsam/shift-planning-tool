package com.example.shiftplanningtool.shift.assignment.event;

public record ShiftAssignmentCancelledEvent(
        Long assignmentId,
        Long shiftId,
        Long assignedUserId
) {
}