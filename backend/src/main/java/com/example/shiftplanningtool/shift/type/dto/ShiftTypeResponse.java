package com.example.shiftplanningtool.shift.type.dto;

import io.swagger.v3.oas.annotations.media.Schema;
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
    @Schema(description = "Start wall time in UTC")
    private LocalTime startTime;
    @Schema(description = "Timezone used for start times", allowableValues = {"UTC"}, requiredMode = Schema.RequiredMode.REQUIRED)
    private String timeZone;
    private Integer durationMinutes;
    private Boolean active;

    private LocalDateTime createdAt;
}
