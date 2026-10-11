package com.example.shiftplanningtool.shift.dto;

import com.example.shiftplanningtool.shift.ShiftStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;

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

    @Schema(description = "Scheduling date in UTC")
    private LocalDate date;
    @Schema(description = "Start wall time in UTC")
    private LocalTime startTime;
    private Integer durationMinutes;
    @Schema(description = "Shift start instant with an explicit UTC offset", example = "2026-10-11T22:00:00Z")
    private OffsetDateTime startDateTime;
    @Schema(description = "Shift end instant with an explicit UTC offset; may be on the following date", example = "2026-10-12T06:00:00Z")
    private OffsetDateTime endDateTime;
    @Schema(description = "Timezone used for scheduling dates and start times", allowableValues = {"UTC"}, requiredMode = Schema.RequiredMode.REQUIRED)
    private String timeZone;

    private Integer requiredWorkers;
    private ShiftStatus status;
    private String note;

    private LocalDateTime createdAt;
}
