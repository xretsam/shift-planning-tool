package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import com.example.shiftplanningtool.shift.dto.UpdateShiftRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ShiftPolicyService {

    private final ShiftAssignmentRepository shiftAssignmentRepository;
    private final Clock clock;

    public void validateCanUpdate(Shift shift, UpdateShiftRequest request) {
        if (shift.isCancelled()) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Cancelled shift cannot be modified"
            );
        }

        if (shift.hasStarted(now())) {
            throw ApplicationException.of(ErrorCode.SHIFT_ALREADY_STARTED);
        }

        long activeAssignmentsCount = countActiveAssignments(shift.getId());
        boolean hasAnyAssignments = shiftAssignmentRepository.existsByShiftId(shift.getId());

        if (request.getShiftTypeId() != null
                && !request.getShiftTypeId().equals(shift.getShiftType().getId())) {

            if (!shift.isDraft()) {
                throw ApplicationException.of(
                        ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                        "Shift type can be changed only for draft shifts"
                );
            }

            if (hasAnyAssignments) {
                throw ApplicationException.of(
                        ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                        "Shift type cannot be changed when assignments already exist"
                );
            }
        }

        if (request.getDate() != null && !request.getDate().equals(shift.getDate()) && hasAnyAssignments) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Shift date cannot be changed when assignments already exist"
            );
        }

        if (request.getRequiredWorkers() != null && request.getRequiredWorkers() < activeAssignmentsCount) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Required workers cannot be less than active assignments count"
            );
        }
    }

    public void validateCanPublish(Shift shift) {
        if (shift.isCancelled()) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Cancelled shift cannot be published"
            );
        }

        if (shift.hasStarted(now())) {
            throw ApplicationException.of(ErrorCode.SHIFT_ALREADY_STARTED);
        }

        if (!shift.isDraft()) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Only draft shift can be published"
            );
        }
    }

    public void validateCanCancel(Shift shift) {
        if (shift.isCancelled()) {
            throw ApplicationException.of(ErrorCode.SHIFT_ALREADY_CANCELLED);
        }

        if (shift.hasStarted(now())) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Started shift cannot be cancelled"
            );
        }
    }

    public void validateCanDelete(Shift shift) {
        if (shift.hasStarted(now())) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Started shift cannot be deleted"
            );
        }

        if (!shift.isDraft()) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Only draft shift can be deleted"
            );
        }

        if (shiftAssignmentRepository.existsByShiftId(shift.getId())) {
            throw ApplicationException.of(
                    ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED,
                    "Shift with assignments cannot be deleted"
            );
        }
    }

    private long countActiveAssignments(Long shiftId) {
        return shiftAssignmentRepository.countByShiftIdAndStatus(
                shiftId,
                ShiftAssignmentStatus.ASSIGNED
        );
    }

    private LocalDateTime now() {
        return LocalDateTime.now(clock);
    }
}