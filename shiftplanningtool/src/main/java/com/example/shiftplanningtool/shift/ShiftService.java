package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.shift.dto.CreateShiftRequest;
import com.example.shiftplanningtool.shift.dto.ShiftFilterRequest;
import com.example.shiftplanningtool.shift.dto.ShiftResponse;
import com.example.shiftplanningtool.shift.dto.UpdateShiftRequest;
import com.example.shiftplanningtool.shift.type.ShiftType;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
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

    public ShiftResponse createShift(CreateShiftRequest request) {
        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Department", "id", request.getDepartmentId()
                ));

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
        return shiftMapper.toResponse(saved);
    }

    public ShiftResponse updateShift(Long shiftId, UpdateShiftRequest request) {
        Shift existing = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));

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
            setShiftType(existing, targetShiftType);
            existing.refreshSnapshotFromShiftType();
        }

        if (request.getDate() != null) {
            existing.setDate(targetDate);
        }
        if (request.getRequiredWorkers() != null) {
            existing.setRequiredWorkers(targetRequiredWorkers);
        }
        if (request.getStatus() != null) {
            existing.setStatus(request.getStatus());
        }
        if (request.getNote() != null) {
            existing.setNote(normalizeNullableText(request.getNote()));
        }

        Shift updated = shiftRepository.save(existing);
        return shiftMapper.toResponse(updated);
    }

    @Transactional
    public ShiftResponse getShiftById(Long shiftId) {
        Shift shift = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));
        return shiftMapper.toResponse(shift);
    }

    @Transactional
    public PageResponse<ShiftResponse> getShifts(
            ShiftFilterRequest filter,
            Pageable pageable
    ) {
        validatePageable(pageable);

        var page = shiftRepository.findAll(
                        ShiftSpecifications.withFilters(filter),
                        pageable
                )
                .map(shiftMapper::toResponse);

        return PageResponse.from(page);
    }

    public void deleteShift(Long shiftId) {
        Shift shift = shiftRepository.findById(shiftId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Shift", "id", shiftId
                ));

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

    private void setShiftType(Shift shift, ShiftType shiftType) {
        try {
            var field = Shift.class.getDeclaredField("shiftType");
            field.setAccessible(true);
            field.set(shift, shiftType);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("Unable to update shift type", e);
        }
    }
}