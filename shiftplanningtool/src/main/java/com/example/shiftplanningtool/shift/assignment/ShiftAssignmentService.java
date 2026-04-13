package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.ShiftStatus;
import com.example.shiftplanningtool.shift.assignment.dto.CreateShiftAssignmentRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentFilterRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentResponse;
import com.example.shiftplanningtool.shift.assignment.dto.UpdateShiftAssignmentRequest;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.ContractStatus;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ShiftAssignmentService {

    private final ShiftAssignmentRepository shiftAssignmentRepository;
    private final ShiftRepository shiftRepository;
    private final UserRepository userRepository;
    private final ContractRepository contractRepository;
    private final ShiftAssignmentMapper shiftAssignmentMapper;
    private final AuthorizationService authorizationService;

    public ShiftAssignmentResponse createAssignment(CreateShiftAssignmentRequest request) {
        Shift shift = shiftRepository.findById(request.getShiftId())
                .orElseThrow(() -> ApplicationException.entityNotFound("Shift", "id", request.getShiftId()));

        User assignedUser = userRepository.findById(request.getAssignedUserId())
                .orElseThrow(() -> ApplicationException.entityNotFound("User", "id", request.getAssignedUserId()));

        User assignedBy = authorizationService.getCurrentUser();

        validateShiftAssignable(shift);
        validateUserDepartmentMatchesShift(assignedUser, shift);
        validateUserIsActive(assignedUser);
        validateUserHasActiveContractOnDate(assignedUser.getId(), shift.getDate());

        if (shiftAssignmentRepository.existsByShiftIdAndAssignedUserId(shift.getId(), assignedUser.getId())) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "User is already assigned to shift");
        }

        validateShiftCapacity(shift);

        ShiftAssignment assignment = new ShiftAssignment(
                shift,
                assignedUser,
                assignedBy
        );

        ShiftAssignment saved = shiftAssignmentRepository.save(assignment);
        refreshShiftStatusIfNeeded(shift);

        return shiftAssignmentMapper.toResponse(saved);
    }

    public ShiftAssignmentResponse updateAssignment(Long assignmentId, UpdateShiftAssignmentRequest request) {
        ShiftAssignment assignment = shiftAssignmentRepository.findById(assignmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("ShiftAssignment", "id", assignmentId));

        if (request.getStatus() != null) {
            assignment.setStatus(request.getStatus());
        }

        ShiftAssignment updated = shiftAssignmentRepository.save(assignment);
        refreshShiftStatusIfNeeded(updated.getShift());

        return shiftAssignmentMapper.toResponse(updated);
    }

    @Transactional
    public ShiftAssignmentResponse getAssignmentById(Long assignmentId) {
        ShiftAssignment assignment = shiftAssignmentRepository.findById(assignmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("ShiftAssignment", "id", assignmentId));
        return shiftAssignmentMapper.toResponse(assignment);
    }

    @Transactional
    public PageResponse<ShiftAssignmentResponse> getAssignments(
            ShiftAssignmentFilterRequest filter,
            Pageable pageable
    ) {
        validatePageable(pageable);

        var page = shiftAssignmentRepository.findAll(
                        ShiftAssignmentSpecifications.withFilters(filter),
                        pageable
                )
                .map(shiftAssignmentMapper::toResponse);

        return PageResponse.from(page);
    }

    public void deleteAssignment(Long assignmentId) {
        ShiftAssignment assignment = shiftAssignmentRepository.findById(assignmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("ShiftAssignment", "id", assignmentId));

        Shift shift = assignment.getShift();

        shiftAssignmentRepository.delete(assignment);
        refreshShiftStatusIfNeeded(shift);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "Page size exceeded");
        }
    }

    private void validateShiftAssignable(Shift shift) {
        if (shift.getStatus() == ShiftStatus.CANCELLED) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "Cannot assign users to a cancelled shift");
        }
    }

    private void validateUserDepartmentMatchesShift(User user, Shift shift) {
        if (user.getDepartment() == null || shift.getDepartment() == null
                || !user.getDepartment().getId().equals(shift.getDepartment().getId())) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "User belongs to a different department");
        }
    }

    private void validateUserIsActive(User user) {
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw ApplicationException.of(ErrorCode.USER_INACTIVE, "User is not active");
        }
    }

    private void validateUserHasActiveContractOnDate(Long userId, LocalDate date) {
        boolean hasActiveContract = contractRepository
                .findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                        userId,
                        ContractStatus.ACTIVE,
                        date,
                        date
                )
                .isPresent();

        if (!hasActiveContract) {
            throw ApplicationException.of(ErrorCode.CONTRACT_NOT_ACTIVE, "User does not have an active contract on the shift date");
        }
    }

    private void validateShiftCapacity(Shift shift) {
        long activeAssignments = shiftAssignmentRepository.countByShiftIdAndStatusIn(
                shift.getId(),
                List.of(
                        ShiftAssignmentStatus.ASSIGNED
                )
        );

        if (activeAssignments >= shift.getRequiredWorkers()) {
            throw ApplicationException.of(ErrorCode.SHIFT_CAPACITY_EXCEEDED, "Shift already has enough assigned workers");
        }
    }

    private void refreshShiftStatusIfNeeded(Shift shift) {
        long activeAssignments = shiftAssignmentRepository.countByShiftIdAndStatusIn(
                shift.getId(),
                List.of(
                        ShiftAssignmentStatus.ASSIGNED
                )
        );

        if (activeAssignments >= shift.getRequiredWorkers()) {
            shift.setStatus(ShiftStatus.FILLED);
        } else if (shift.getStatus() == ShiftStatus.FILLED) {
            shift.setStatus(ShiftStatus.OPEN);
        } else if (shift.getStatus() == ShiftStatus.DRAFT && activeAssignments > 0) {
            shift.setStatus(ShiftStatus.OPEN);
        }

        shiftRepository.save(shift);
    }
}