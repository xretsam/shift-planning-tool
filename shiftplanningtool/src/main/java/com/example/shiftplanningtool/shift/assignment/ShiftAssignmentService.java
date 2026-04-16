package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.ShiftStatusManager;
import com.example.shiftplanningtool.shift.assignment.dto.CreateShiftAssignmentRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentFilterRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentResponse;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCancelledEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCreatedEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentDeclinedEvent;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Transactional
public class ShiftAssignmentService {

    private final ShiftAssignmentRepository shiftAssignmentRepository;
    private final ShiftAssignmentMapper shiftAssignmentMapper;
    private final ShiftAssignmentPolicyService shiftAssignmentPolicyService;
    private final ShiftRepository shiftRepository;
    private final UserRepository userRepository;
    private final ShiftStatusManager shiftStatusManager;
    private final AuthorizationService authorizationService;
    private final ApplicationEventPublisher eventPublisher;

    public ShiftAssignmentResponse createAssignment(CreateShiftAssignmentRequest request) {
        Shift shift = shiftRepository.findById(request.getShiftId())
                .orElseThrow(() -> ApplicationException.entityNotFound("Shift", "id", request.getShiftId()));

        User assignedUser = userRepository.findById(request.getAssignedUserId())
                .orElseThrow(() -> ApplicationException.entityNotFound("User", "id", request.getAssignedUserId()));

        User assignedBy = authorizationService.getCurrentUser();

        shiftAssignmentPolicyService.validateCanAssign(shift, assignedUser);

        ShiftAssignment assignment = new ShiftAssignment(shift, assignedUser, assignedBy);
        ShiftAssignment saved = shiftAssignmentRepository.save(assignment);

        shiftStatusManager.recalculateStatus(shift);

        eventPublisher.publishEvent(
                new ShiftAssignmentCreatedEvent(
                        saved.getId(),
                        saved.getShift().getId(),
                        saved.getAssignedUser().getId(),
                        saved.getAssignedBy().getId()
                )
        );

        return shiftAssignmentMapper.toResponse(saved);
    }

    public ShiftAssignmentResponse getAssignmentById(Long assignmentId) {
        ShiftAssignment assignment = shiftAssignmentRepository.findById(assignmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("ShiftAssignment", "id", assignmentId));

        return shiftAssignmentMapper.toResponse(assignment);
    }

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

    public ShiftAssignmentResponse declineAssignment(Long assignmentId) {
        ShiftAssignment assignment = shiftAssignmentRepository.findById(assignmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("ShiftAssignment", "id", assignmentId));

        Long actingUserId = authorizationService.getCurrentUser().getId();

        shiftAssignmentPolicyService.validateCanDecline(assignment, actingUserId);

        assignment.decline();
        ShiftAssignment updated = shiftAssignmentRepository.save(assignment);

        shiftStatusManager.recalculateStatus(assignment.getShift());

        eventPublisher.publishEvent(
                new ShiftAssignmentDeclinedEvent(
                        updated.getId(),
                        updated.getShift().getId(),
                        updated.getAssignedUser().getId()
                )
        );

        return shiftAssignmentMapper.toResponse(updated);
    }

    public ShiftAssignmentResponse cancelAssignment(Long assignmentId) {
        ShiftAssignment assignment = shiftAssignmentRepository.findById(assignmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("ShiftAssignment", "id", assignmentId));

        shiftAssignmentPolicyService.validateCanCancel(assignment);

        assignment.cancel();
        ShiftAssignment updated = shiftAssignmentRepository.save(assignment);

        shiftStatusManager.recalculateStatus(assignment.getShift());

        eventPublisher.publishEvent(
                new ShiftAssignmentCancelledEvent(
                        updated.getId(),
                        updated.getShift().getId(),
                        updated.getAssignedUser().getId()
                )
        );

        return shiftAssignmentMapper.toResponse(updated);
    }

    public void cancelAllActiveAssignmentsForShift(Long shiftId) {
        Shift shift = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Shift", "id", shiftId));

        var activeAssignments = shiftAssignmentRepository.findByShiftIdAndStatus(
                shiftId,
                ShiftAssignmentStatus.ASSIGNED
        );

        for (ShiftAssignment assignment : activeAssignments) {
            assignment.cancel();
        }

        shiftAssignmentRepository.saveAll(activeAssignments);
        shiftStatusManager.recalculateStatus(shift);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Page size must not exceed 100"
            );
        }
    }
}