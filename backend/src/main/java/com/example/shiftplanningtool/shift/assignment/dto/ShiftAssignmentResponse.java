package com.example.shiftplanningtool.shift.assignment.dto;

import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;

@Getter
@Builder
public class ShiftAssignmentResponse {

    private Long id;

    private Long shiftId;
    private Long departmentId;
    private String departmentName;

    @Schema(description = "Scheduling date in UTC")
    private LocalDate shiftDate;
    private String shiftTypeName;
    @Schema(description = "Start wall time in UTC")
    private LocalTime shiftStartTime;
    private Integer shiftDurationMinutes;
    @Schema(description = "Shift start instant with an explicit UTC offset")
    private OffsetDateTime shiftStartDateTime;
    @Schema(description = "Shift end instant with an explicit UTC offset; may be on the following date")
    private OffsetDateTime shiftEndDateTime;
    @Schema(description = "Timezone used for scheduling dates and start times", allowableValues = {"UTC"}, requiredMode = Schema.RequiredMode.REQUIRED)
    private String timeZone;

    private Long assignedUserId;
    private String assignedUserFullName;

    private Long assignedByUserId;
    private String assignedByUserFullName;

    private ShiftAssignmentStatus status;
    private LocalDateTime createdAt;
}
