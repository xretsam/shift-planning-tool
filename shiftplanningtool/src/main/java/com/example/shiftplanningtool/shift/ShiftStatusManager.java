package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ShiftStatusManager {

    private final ShiftAssignmentRepository shiftAssignmentRepository;

    public void recalculateStatus(Shift shift) {
        if (shift.getStatus() == ShiftStatus.DRAFT || shift.getStatus() == ShiftStatus.CANCELLED) {
            return;
        }

        long assignedCount = shiftAssignmentRepository.countByShiftIdAndStatus(
                shift.getId(),
                ShiftAssignmentStatus.ASSIGNED
        );

        if (assignedCount >= shift.getRequiredWorkers()) {
            shift.markFilled();
        } else {
            shift.reopen();
        }
    }
}