package com.example.shiftplanningtool.shift.assignment.event;

public record ShiftAssignmentCreatedEvent(
        Long assignmentId,
        Long shiftId,
        Long assignedUserId,
        Long assignedByUserId
) {
}