package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentResponse;
import com.example.shiftplanningtool.time.SchedulingTime;
import org.springframework.stereotype.Component;

@Component
public class ShiftAssignmentMapper {

    public ShiftAssignmentResponse toResponse(ShiftAssignment assignment) {
        return ShiftAssignmentResponse.builder()
                .id(assignment.getId())
                .shiftId(assignment.getShift() != null ? assignment.getShift().getId() : null)
                .departmentId(
                        assignment.getShift() != null && assignment.getShift().getDepartment() != null
                                ? assignment.getShift().getDepartment().getId()
                                : null
                )
                .departmentName(
                        assignment.getShift() != null && assignment.getShift().getDepartment() != null
                                ? assignment.getShift().getDepartment().getName()
                                : null
                )
                .shiftDate(assignment.getShift() != null ? assignment.getShift().getDate() : null)
                .shiftTypeName(assignment.getShift() != null ? assignment.getShift().getShiftTypeName() : null)
                .shiftStartTime(assignment.getShift() != null ? assignment.getShift().getStartTime() : null)
                .shiftDurationMinutes(assignment.getShift() != null ? assignment.getShift().getDurationMinutes() : null)
                .shiftStartDateTime(assignment.getShift() != null ? SchedulingTime.toResponse(assignment.getShift().getStartDateTime()) : null)
                .shiftEndDateTime(assignment.getShift() != null ? SchedulingTime.toResponse(assignment.getShift().getEndDateTime()) : null)
                .timeZone(SchedulingTime.TIME_ZONE)
                .assignedUserId(assignment.getAssignedUser() != null ? assignment.getAssignedUser().getId() : null)
                .assignedUserFullName(assignment.getAssignedUser() != null ? assignment.getAssignedUser().getFullName() : null)
                .assignedByUserId(assignment.getAssignedBy() != null ? assignment.getAssignedBy().getId() : null)
                .assignedByUserFullName(assignment.getAssignedBy() != null ? assignment.getAssignedBy().getFullName() : null)
                .status(assignment.getStatus())
                .createdAt(assignment.getCreatedAt())
                .build();
    }
}
