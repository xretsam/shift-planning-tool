package com.example.shiftplanningtool.shift.type.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.time.LocalTime;

@Getter
@Builder
public class ShiftTypeResponse {

    private Long id;

    private Long departmentId;
    private String departmentName;

    private String name;
    private String description;
    private String colorCode;
    private LocalTime startTime;
    private Integer durationMinutes;
    private Boolean active;

    private LocalDateTime createdAt;
}