package com.example.shiftplanningtool.shift.assignment.dto;

import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class ShiftAssignmentFilterRequest {
    private Long shiftId;
    private Long assignedUserId;
    private Long departmentId;
    private ShiftAssignmentStatus status;
    private LocalDate dateFrom;
    private LocalDate dateTo;
}