package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentService;
import com.example.shiftplanningtool.shift.dto.CreateShiftRequest;
import com.example.shiftplanningtool.shift.dto.ShiftFilterRequest;
import com.example.shiftplanningtool.shift.dto.ShiftResponse;
import com.example.shiftplanningtool.shift.dto.UpdateShiftRequest;
import com.example.shiftplanningtool.shift.event.ShiftCancelledEvent;
import com.example.shiftplanningtool.shift.event.ShiftCreatedEvent;
import com.example.shiftplanningtool.shift.event.ShiftPublishedEvent;
import com.example.shiftplanningtool.shift.type.ShiftType;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import com.example.shiftplanningtool.user.User;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Transactional
public class ShiftService {

    private final ShiftRepository shiftRepository;
    private final DepartmentRepository departmentRepository;
    private final ShiftTypeRepository shiftTypeRepository;
    private final ShiftMapper shiftMapper;
    private final ShiftPolicyService shiftPolicyService;
    private final ShiftStatusManager shiftStatusManager;
    private final ShiftAssignmentService shiftAssignmentService;
    private final ShiftAccessPolicy shiftAccessPolicy;
    private final AuthorizationService authorizationService;
    private final ApplicationEventPublisher eventPublisher;

    public ShiftResponse createShift(CreateShiftRequest request) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Department", "id", request.getDepartmentId()
                ));

        shiftAccessPolicy.ensureCanCreateShift(actor, department);

        ShiftType shiftType = shiftTypeRepository.findById(request.getShiftTypeId())
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "ShiftType", "id", request.getShiftTypeId()
                ));

        validateShiftTypeBelongsToDepartment(shiftType, department);
        validateShiftTypeIsActive(shiftType);
        validateRequiredWorkers(request.getRequiredWorkers());

        if (shiftRepository.existsByDepartmentIdAndDateAndShiftTypeId(
                department.getId(),
                request.getDate(),
                shiftType.getId()
        )) {
            throw ApplicationException.duplicateEntity(
                    "Shift",
                    "departmentId+date+shiftTypeId",
                    department.getId() + ":" + request.getDate() + ":" + shiftType.getId()
            );
        }

        Shift shift = new Shift(
                department,
                shiftType,
                request.getDate(),
                request.getRequiredWorkers(),
                normalizeNullableText(request.getNote())
        );

        Shift saved = shiftRepository.save(shift);
        eventPublisher.publishEvent(new ShiftCreatedEvent(saved.getId()));

        return shiftMapper.toResponse(saved);
    }

    public ShiftResponse updateShift(Long shiftId, UpdateShiftRequest request) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        Shift existing = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));

        shiftAccessPolicy.ensureCanEditShift(actor, existing);
        shiftPolicyService.validateCanUpdate(existing, request);

        ShiftType targetShiftType = existing.getShiftType();
        if (request.getShiftTypeId() != null) {
            targetShiftType = shiftTypeRepository.findById(request.getShiftTypeId())
                    .orElseThrow(() -> ApplicationException.entityNotFound(
                            "ShiftType", "id", request.getShiftTypeId()
                    ));

            validateShiftTypeBelongsToDepartment(targetShiftType, existing.getDepartment());
            validateShiftTypeIsActive(targetShiftType);
        }

        java.time.LocalDate targetDate = request.getDate() != null
                ? request.getDate()
                : existing.getDate();

        Integer targetRequiredWorkers = request.getRequiredWorkers() != null
                ? request.getRequiredWorkers()
                : existing.getRequiredWorkers();

        validateRequiredWorkers(targetRequiredWorkers);

        boolean uniqueKeyChanged = !existing.getShiftType().getId().equals(targetShiftType.getId())
                || !existing.getDate().equals(targetDate);

        if (uniqueKeyChanged && shiftRepository.existsByDepartmentIdAndDateAndShiftTypeId(
                existing.getDepartment().getId(),
                targetDate,
                targetShiftType.getId()
        )) {
            throw ApplicationException.duplicateEntity(
                    "Shift",
                    "departmentId+date+shiftTypeId",
                    existing.getDepartment().getId() + ":" + targetDate + ":" + targetShiftType.getId()
            );
        }

        if (request.getShiftTypeId() != null) {
            existing.changeShiftType(targetShiftType);
        }

        if (request.getDate() != null) {
            existing.changeDate(targetDate);
        }

        if (request.getRequiredWorkers() != null) {
            existing.changeRequiredWorkers(targetRequiredWorkers);
            shiftStatusManager.recalculateStatus(existing);
        }

        if (request.getNote() != null) {
            existing.changeNote(normalizeNullableText(request.getNote()));
        }

        Shift updated = shiftRepository.save(existing);
        return shiftMapper.toResponse(updated);
    }

    public ShiftResponse publishShift(Long shiftId) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        Shift shift = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));

        shiftAccessPolicy.ensureCanEditShift(actor, shift);
        shiftPolicyService.validateCanPublish(shift);

        shift.publish();

        Shift saved = shiftRepository.save(shift);
        eventPublisher.publishEvent(new ShiftPublishedEvent(saved.getId()));

        return shiftMapper.toResponse(saved);
    }

    public ShiftResponse cancelShift(Long shiftId) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        Shift shift = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));

        shiftAccessPolicy.ensureCanEditShift(actor, shift);
        shiftPolicyService.validateCanCancel(shift);

        shiftAssignmentService.cancelAllActiveAssignmentsForShift(shiftId);
        shift.cancel();

        Shift saved = shiftRepository.save(shift);
        eventPublisher.publishEvent(new ShiftCancelledEvent(saved.getId()));

        return shiftMapper.toResponse(saved);
    }

    @Transactional
    public ShiftResponse getShiftById(Long shiftId) {
        authorizationService.requirePermission(Permission.SHIFT_VIEW);

        User actor = authorizationService.getCurrentUser();

        Shift shift = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));

        shiftAccessPolicy.ensureCanViewShift(actor, shift);

        return shiftMapper.toResponse(shift);
    }

    @Transactional
    public PageResponse<ShiftResponse> getShifts(
            ShiftFilterRequest filter,
            Pageable pageable
    ) {
        authorizationService.requirePermission(Permission.SHIFT_VIEW);

        User actor = authorizationService.getCurrentUser();
        ShiftFilterRequest scopedFilter = shiftAccessPolicy.applyViewScope(actor, filter);

        validatePageable(pageable);

        var page = shiftRepository.findAll(
                        ShiftSpecifications.withFilters(scopedFilter),
                        pageable
                )
                .map(shiftMapper::toResponse);

        return PageResponse.from(page);
    }

    public void deleteShift(Long shiftId) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        Shift shift = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));

        shiftAccessPolicy.ensureCanEditShift(actor, shift);
        shiftPolicyService.validateCanDelete(shift);

        shiftRepository.delete(shift);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Page size must not exceed 100"
            );
        }
    }

    private void validateRequiredWorkers(Integer requiredWorkers) {
        if (requiredWorkers == null || requiredWorkers < 1) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "requiredWorkers must be greater than 0"
            );
        }
    }

    private void validateShiftTypeBelongsToDepartment(ShiftType shiftType, Department department) {
        if (!shiftType.getDepartment().getId().equals(department.getId())) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Shift type belongs to a different department"
            );
        }
    }

    private void validateShiftTypeIsActive(ShiftType shiftType) {
        if (!Boolean.TRUE.equals(shiftType.getActive())) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Shift type is inactive"
            );
        }
    }

    private String normalizeNullableText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
