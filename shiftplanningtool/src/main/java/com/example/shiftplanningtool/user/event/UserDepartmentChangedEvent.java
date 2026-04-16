package com.example.shiftplanningtool.user.event;

public record UserDepartmentChangedEvent(
        Long userId,
        Long oldDepartmentId,
        Long newDepartmentId
) {
}