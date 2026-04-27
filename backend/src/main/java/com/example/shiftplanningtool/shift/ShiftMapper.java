package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.shift.dto.ShiftResponse;
import org.springframework.stereotype.Component;

@Component
public class ShiftMapper {

    public ShiftResponse toResponse(Shift shift) {
        return ShiftResponse.builder()
                .id(shift.getId())
                .departmentId(shift.getDepartment() != null ? shift.getDepartment().getId() : null)
                .departmentName(shift.getDepartment() != null ? shift.getDepartment().getName() : null)
                .shiftTypeId(shift.getShiftType() != null ? shift.getShiftType().getId() : null)
                .shiftTypeName(shift.getShiftTypeName())
                .shiftTypeDescription(shift.getShiftTypeDescription())
                .colorCode(shift.getColorCode())
                .date(shift.getDate())
                .startTime(shift.getStartTime())
                .durationMinutes(shift.getDurationMinutes())
                .startDateTime(shift.getStartDateTime())
                .endDateTime(shift.getEndDateTime())
                .requiredWorkers(shift.getRequiredWorkers())
                .status(shift.getStatus())
                .note(shift.getNote())
                .createdAt(shift.getCreatedAt())
                .build();
    }
}