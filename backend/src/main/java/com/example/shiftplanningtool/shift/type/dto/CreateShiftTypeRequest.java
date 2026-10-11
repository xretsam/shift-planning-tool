package com.example.shiftplanningtool.shift.type.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalTime;

@Getter
@Setter
public class CreateShiftTypeRequest {

    @NotNull
    private Long departmentId;

    @NotBlank
    @Size(max = 100)
    private String name;

    @Size(max = 255)
    private String description;

    @Size(max = 20)
    private String colorCode;

    @NotNull
    @Schema(description = "Start wall time in UTC, supplied as HH:mm or HH:mm:ss")
    private LocalTime startTime;

    @NotNull
    @Min(1)
    @Max(24 * 60)
    private Integer durationMinutes;

    private Boolean active = true;
}
