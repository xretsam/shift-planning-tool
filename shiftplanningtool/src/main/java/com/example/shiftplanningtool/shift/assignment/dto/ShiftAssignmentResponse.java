package com.example.shiftplanningtool.shift.assignment.dto;

import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Getter
@Builder
public class ShiftAssignmentResponse {

    private Long id;

    private Long shiftId;
    private Long departmentId;
    private String departmentName;

    private LocalDate shiftDate;
    private String shiftTypeName;
    private LocalTime shiftStartTime;
    private Integer shiftDurationMinutes;

    private Long assignedUserId;
    private String assignedUserFullName;

    private Long assignedByUserId;
    private String assignedByUserFullName;

    private ShiftAssignmentStatus status;
    private LocalDateTime createdAt;
}