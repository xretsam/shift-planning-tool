package com.example.shiftplanningtool.support.factory;

import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignment;
import com.example.shiftplanningtool.user.User;

public final class ShiftAssignmentTestFactory {

    private ShiftAssignmentTestFactory() {
    }

    public static ShiftAssignment assigned(
            Shift shift,
            User assignedUser,
            User assignedBy
    ) {
        return new ShiftAssignment(shift, assignedUser, assignedBy);
    }

    public static ShiftAssignment declined(
            Shift shift,
            User assignedUser,
            User assignedBy
    ) {
        ShiftAssignment assignment = new ShiftAssignment(shift, assignedUser, assignedBy);
        assignment.decline();
        return assignment;
    }

    public static ShiftAssignment cancelled(
            Shift shift,
            User assignedUser,
            User assignedBy
    ) {
        ShiftAssignment assignment = new ShiftAssignment(shift, assignedUser, assignedBy);
        assignment.cancel();
        return assignment;
    }
}