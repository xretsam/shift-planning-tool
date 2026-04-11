package com.example.shiftplanningtool.shift.assignment.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateShiftAssignmentRequest {

    @NotNull
    private Long shiftId;

    @NotNull
    private Long assignedUserId;
}