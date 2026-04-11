package com.example.shiftplanningtool.shift.assignment.dto;

import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateShiftAssignmentRequest {
    private ShiftAssignmentStatus status;
}