package com.example.shiftplanningtool.support.factory;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.type.ShiftType;

import java.time.LocalDate;

public final class ShiftTestFactory {

    private ShiftTestFactory() {
    }

    public static Shift shift(
            Department department,
            ShiftType shiftType,
            LocalDate date,
            int requiredWorkers
    ) {
        return new Shift(
                department,
                shiftType,
                date,
                requiredWorkers,
                null
        );
    }

    public static Shift shiftWithNote(
            Department department,
            ShiftType shiftType,
            LocalDate date,
            int requiredWorkers,
            String note
    ) {
        return new Shift(
                department,
                shiftType,
                date,
                requiredWorkers,
                note
        );
    }

    public static Shift openShift(
            Department department,
            ShiftType shiftType,
            LocalDate date,
            int requiredWorkers
    ) {
        Shift shift = new Shift(department, shiftType, date, requiredWorkers, null);
        shift.publish();
        return shift;
    }

    public static Shift filledShift(
            Department department,
            ShiftType shiftType,
            LocalDate date,
            int requiredWorkers
    ) {
        Shift shift = new Shift(department, shiftType, date, requiredWorkers, null);
        shift.publish();
        shift.markFilled();
        return shift;
    }

    public static Shift cancelledShift(
            Department department,
            ShiftType shiftType,
            LocalDate date,
            int requiredWorkers
    ) {
        Shift shift = new Shift(department, shiftType, date, requiredWorkers, null);
        shift.cancel();
        return shift;
    }
}