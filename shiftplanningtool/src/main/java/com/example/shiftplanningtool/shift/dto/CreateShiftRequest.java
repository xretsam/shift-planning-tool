package com.example.shiftplanningtool.shift.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class CreateShiftRequest {

    @NotNull
    private Long departmentId;

    @NotNull
    private Long shiftTypeId;

    @NotNull
    private LocalDate date;

    @NotNull
    @Min(1)
    private Integer requiredWorkers;

    @Size(max = 500)
    private String note;
}