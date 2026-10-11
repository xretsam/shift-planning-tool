package com.example.shiftplanningtool.shift.type;

import com.example.shiftplanningtool.shift.type.dto.ShiftTypeResponse;
import com.example.shiftplanningtool.time.SchedulingTime;
import org.springframework.stereotype.Component;

@Component
public class ShiftTypeMapper {

    public ShiftTypeResponse toResponse(ShiftType shiftType) {
        return ShiftTypeResponse.builder()
                .id(shiftType.getId())
                .departmentId(shiftType.getDepartment() != null ? shiftType.getDepartment().getId() : null)
                .departmentName(shiftType.getDepartment() != null ? shiftType.getDepartment().getName() : null)
                .name(shiftType.getName())
                .description(shiftType.getDescription())
                .colorCode(shiftType.getColorCode())
                .startTime(shiftType.getStartTime())
                .timeZone(SchedulingTime.TIME_ZONE)
                .durationMinutes(shiftType.getDurationMinutes())
                .active(shiftType.getActive())
                .createdAt(shiftType.getCreatedAt())
                .build();
    }
}
