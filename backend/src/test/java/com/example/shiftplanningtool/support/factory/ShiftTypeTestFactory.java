package com.example.shiftplanningtool.support.factory;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.shift.type.ShiftType;

import java.time.LocalTime;

public final class ShiftTypeTestFactory {

    private ShiftTypeTestFactory() {
    }

    public static ShiftType shiftType(Department department) {
        ShiftType shiftType = new ShiftType(
                department,
                "Morning Shift",
                "Default morning shift",
                "#00AAFF",
                LocalTime.of(8, 0),
                480
        );
        shiftType.setActive(true);
        return shiftType;
    }

    public static ShiftType shiftType(
            Department department,
            String name,
            LocalTime startTime,
            Integer durationMinutes
    ) {
        ShiftType shiftType = new ShiftType(
                department,
                name,
                null,
                null,
                startTime,
                durationMinutes
        );
        shiftType.setActive(true);
        return shiftType;
    }

    public static ShiftType inactiveShiftType(Department department, String name) {
        ShiftType shiftType = new ShiftType(
                department,
                name,
                null,
                null,
                LocalTime.of(8, 0),
                480
        );
        shiftType.setActive(false);
        return shiftType;
    }
}