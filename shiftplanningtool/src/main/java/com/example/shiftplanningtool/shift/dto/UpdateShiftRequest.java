package com.example.shiftplanningtool.shift.dto;

import com.example.shiftplanningtool.shift.ShiftStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class UpdateShiftRequest {

    private Long shiftTypeId;
    private LocalDate date;

    @Min(1)
    private Integer requiredWorkers;

    private ShiftStatus status;

    @Size(max = 500)
    private String note;
}