package com.example.shiftplanningtool.shift.dto;

import com.example.shiftplanningtool.shift.ShiftStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Getter
@Builder
public class ShiftResponse {

    private Long id;

    private Long departmentId;
    private String departmentName;

    private Long shiftTypeId;
    private String shiftTypeName;
    private String shiftTypeDescription;
    private String colorCode;

    private LocalDate date;
    private LocalTime startTime;
    private Integer durationMinutes;
    private LocalDateTime startDateTime;
    private LocalDateTime endDateTime;

    private Integer requiredWorkers;
    private ShiftStatus status;
    private String note;

    private LocalDateTime createdAt;
}