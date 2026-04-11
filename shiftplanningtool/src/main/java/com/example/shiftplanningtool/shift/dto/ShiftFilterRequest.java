package com.example.shiftplanningtool.shift.dto;

import com.example.shiftplanningtool.shift.ShiftStatus;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class ShiftFilterRequest {
    private Long departmentId;
    private Long shiftTypeId;
    private ShiftStatus status;
    private LocalDate dateFrom;
    private LocalDate dateTo;
}