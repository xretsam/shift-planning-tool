package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftStatus;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import com.example.shiftplanningtool.user.contract.ContractStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ShiftAssignmentPolicyService {

    private final ShiftAssignmentRepository shiftAssignmentRepository;
    private final ContractRepository contractRepository;
    private final Clock clock;

    public void validateCanAssign(Shift shift, User user) {
        validateCapacityAvailable(shift);
        validateShiftOpenForAssignment(shift);
        validateUserEligibleForShift(user, shift);
        validateNoDuplicateAssignment(shift.getId(), user.getId());
        validateNoOverlap(user, shift);
    }

    public void validateCanDecline(ShiftAssignment assignment, Long actingUserId) {
        if (assignment.getStatus() != ShiftAssignmentStatus.ASSIGNED) {
            throw ApplicationException.of(ErrorCode.SHIFT_ASSIGNMENT_ALREADY_PROCESSED);
        }

        if (!assignment.getAssignedUser().getId().equals(actingUserId)) {
            throw ApplicationException.of(
                    ErrorCode.ACCESS_DENIED,
                    "Only assigned user can decline this assignment"
            );
        }

        if (!assignment.getShift().getStartDateTime().isAfter(LocalDateTime.now(clock))) {
            throw ApplicationException.of(ErrorCode.SHIFT_ALREADY_STARTED);
        }
    }

    public void validateCanCancel(ShiftAssignment assignment) {
        if (assignment.getStatus() != ShiftAssignmentStatus.ASSIGNED) {
            throw ApplicationException.of(ErrorCode.SHIFT_ASSIGNMENT_ALREADY_PROCESSED);
        }

        if (!assignment.getShift().getStartDateTime().isAfter(LocalDateTime.now(clock))) {
            throw ApplicationException.of(ErrorCode.SHIFT_ALREADY_STARTED);
        }
    }

    private void validateShiftOpenForAssignment(Shift shift) {
        if (shift.getStatus() == ShiftStatus.CANCELLED) {
            throw ApplicationException.of(ErrorCode.SHIFT_ALREADY_CANCELLED);
        }

        if (shift.getStatus() != ShiftStatus.OPEN) {
            throw ApplicationException.of(ErrorCode.SHIFT_NOT_OPEN);
        }

        if (!shift.getStartDateTime().isAfter(LocalDateTime.now(clock))) {
            throw ApplicationException.of(ErrorCode.SHIFT_ALREADY_STARTED);
        }
    }

    private void validateUserEligibleForShift(User user, Shift shift) {
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw ApplicationException.of(ErrorCode.USER_INACTIVE);
        }

        if (!user.getDepartment().getId().equals(shift.getDepartment().getId())) {
            throw ApplicationException.of(ErrorCode.USER_DEPARTMENT_MISMATCH);
        }

        boolean hasActiveContract = contractRepository
                .findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                        user.getId(),
                        ContractStatus.ACTIVE,
                        shift.getDate(),
                        shift.getDate()
                )
                .isPresent();

        if (!hasActiveContract) {
            throw ApplicationException.of(ErrorCode.CONTRACT_NOT_ACTIVE);
        }
    }

    private void validateNoDuplicateAssignment(Long shiftId, Long userId) {
        if (shiftAssignmentRepository.existsByShiftIdAndAssignedUserId(shiftId, userId)) {
            throw ApplicationException.of(ErrorCode.SHIFT_ASSIGNMENT_ALREADY_EXISTS);
        }
    }

    private void validateCapacityAvailable(Shift shift) {
        long assignedCount = shiftAssignmentRepository.countByShiftIdAndStatus(
                shift.getId(),
                ShiftAssignmentStatus.ASSIGNED
        );

        if (assignedCount >= shift.getRequiredWorkers()) {
            throw ApplicationException.of(ErrorCode.SHIFT_CAPACITY_EXCEEDED);
        }
    }

    private void validateNoOverlap(User user, Shift candidateShift) {
        LocalDate from = candidateShift.getDate().minusDays(1);
        LocalDate to = candidateShift.getDate().plusDays(1);

        var assignments = shiftAssignmentRepository.findByAssignedUserIdAndStatusAndShift_DateBetween(
                user.getId(),
                ShiftAssignmentStatus.ASSIGNED,
                from,
                to
        );

        LocalDateTime candidateStart = candidateShift.getStartDateTime();
        LocalDateTime candidateEnd = candidateShift.getEndDateTime();

        boolean overlapExists = assignments.stream()
                .map(ShiftAssignment::getShift)
                .filter(existingShift -> existingShift.getStatus() != ShiftStatus.CANCELLED)
                .anyMatch(existingShift ->
                        existingShift.getStartDateTime().isBefore(candidateEnd)
                                && candidateStart.isBefore(existingShift.getEndDateTime())
                );

        if (overlapExists) {
            throw ApplicationException.of(ErrorCode.SHIFT_ASSIGNMENT_OVERLAP);
        }
    }
}