package com.example.shiftplanningtool.shift.type;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.type.dto.CreateShiftTypeRequest;
import com.example.shiftplanningtool.shift.type.dto.ShiftTypeFilterRequest;
import com.example.shiftplanningtool.shift.type.dto.ShiftTypeResponse;
import com.example.shiftplanningtool.shift.type.dto.UpdateShiftTypeRequest;
import com.example.shiftplanningtool.user.User;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Transactional
public class ShiftTypeService {

    private final ShiftTypeRepository shiftTypeRepository;
    private final ShiftRepository shiftRepository;
    private final DepartmentRepository departmentRepository;
    private final ShiftTypeMapper shiftTypeMapper;
    private final AuthorizationService authorizationService;
    private final ShiftTypeAccessPolicy shiftTypeAccessPolicy;

    public ShiftTypeResponse createShiftType(CreateShiftTypeRequest request) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Department", "id", request.getDepartmentId()
                ));

        shiftTypeAccessPolicy.ensureCanCreateShiftType(actor, department);

        String normalizedName = normalizeName(request.getName());

        if (shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(department.getId(), normalizedName)) {
            throw ApplicationException.duplicateEntity(
                    "ShiftType",
                    "departmentId+name",
                    department.getId() + ":" + normalizedName
            );
        }

        validateDuration(request.getDurationMinutes());

        ShiftType shiftType = new ShiftType(
                department,
                normalizedName,
                normalizeNullableText(request.getDescription()),
                normalizeNullableText(request.getColorCode()),
                request.getStartTime(),
                request.getDurationMinutes()
        );
        shiftType.setActive(request.getActive() != null ? request.getActive() : true);

        ShiftType saved = shiftTypeRepository.save(shiftType);
        return shiftTypeMapper.toResponse(saved);
    }

    public ShiftTypeResponse updateShiftType(Long shiftTypeId, UpdateShiftTypeRequest request) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        ShiftType existing = shiftTypeRepository.findById(shiftTypeId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "ShiftType", "id", shiftTypeId
                ));

        shiftTypeAccessPolicy.ensureCanEditShiftType(actor, existing);

        Department targetDepartment = existing.getDepartment();
//        if (request.getDepartmentId() != null) {
//            targetDepartment = departmentRepository.findById(request.getDepartmentId())
//                    .orElseThrow(() -> ApplicationException.entityNotFound(
//                            "Department", "id", request.getDepartmentId()
//                    ));
//        }

        String targetName = request.getName() != null
                ? normalizeName(request.getName())
                : existing.getName();

        if ((!existing.getDepartment().getId().equals(targetDepartment.getId())
                || !existing.getName().equalsIgnoreCase(targetName))
                && shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(targetDepartment.getId(), targetName)) {
            throw ApplicationException.duplicateEntity(
                    "ShiftType",
                    "departmentId+name",
                    targetDepartment.getId() + ":" + targetName
            );
        }

        if (request.getName() != null) {
            existing.setName(targetName);
        }
        if (request.getDescription() != null) {
            existing.setDescription(normalizeNullableText(request.getDescription()));
        }
        if (request.getColorCode() != null) {
            existing.setColorCode(normalizeNullableText(request.getColorCode()));
        }
        if (request.getStartTime() != null) {
            existing.setStartTime(request.getStartTime());
        }
        if (request.getDurationMinutes() != null) {
            validateDuration(request.getDurationMinutes());
            existing.setDurationMinutes(request.getDurationMinutes());
        }
        if (request.getActive() != null) {
            existing.setActive(request.getActive());
        }

        ShiftType updated = shiftTypeRepository.save(existing);
        return shiftTypeMapper.toResponse(updated);
    }

    @Transactional
    public ShiftTypeResponse getShiftTypeById(Long shiftTypeId) {
        authorizationService.requirePermission(Permission.SHIFT_VIEW);

        User actor = authorizationService.getCurrentUser();

        ShiftType shiftType = shiftTypeRepository.findById(shiftTypeId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "ShiftType", "id", shiftTypeId
                ));

        shiftTypeAccessPolicy.ensureCanViewShiftType(actor, shiftType);
        return shiftTypeMapper.toResponse(shiftType);
    }

    @Transactional
    public PageResponse<ShiftTypeResponse> getShiftTypes(
            ShiftTypeFilterRequest filter,
            Pageable pageable
    ) {
        authorizationService.requirePermission(Permission.SHIFT_VIEW);

        User actor = authorizationService.getCurrentUser();
        ShiftTypeFilterRequest scopedFilter = shiftTypeAccessPolicy.applyViewScope(actor, filter);

        validatePageable(pageable);

        var page = shiftTypeRepository.findAll(
                        ShiftTypeSpecifications.withFilters(scopedFilter),
                        pageable
                )
                .map(shiftTypeMapper::toResponse);

        return PageResponse.from(page);
    }

    public ShiftTypeResponse activateShiftType(Long shiftTypeId) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        ShiftType shiftType = shiftTypeRepository.findById(shiftTypeId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "ShiftType", "id", shiftTypeId
                ));

        shiftTypeAccessPolicy.ensureCanEditShiftType(actor, shiftType);

        shiftType.setActive(true);
        return shiftTypeMapper.toResponse(shiftTypeRepository.save(shiftType));
    }

    public ShiftTypeResponse deactivateShiftType(Long shiftTypeId) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        ShiftType shiftType = shiftTypeRepository.findById(shiftTypeId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "ShiftType", "id", shiftTypeId
                ));

        shiftTypeAccessPolicy.ensureCanEditShiftType(actor, shiftType);

        shiftType.setActive(false);
        return shiftTypeMapper.toResponse(shiftTypeRepository.save(shiftType));
    }

    public void deleteShiftType(Long shiftTypeId) {
        authorizationService.requirePermission(Permission.SHIFT_EDIT);

        User actor = authorizationService.getCurrentUser();

        ShiftType shiftType = shiftTypeRepository.findById(shiftTypeId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "ShiftType", "id", shiftTypeId
                ));

        shiftTypeAccessPolicy.ensureCanEditShiftType(actor, shiftType);

        if (shiftRepository.existsByShiftTypeId(shiftTypeId)) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR,
                    "Cannot delete shift type that is referenced by existing shifts. Deactivate it instead.");
        }

        shiftTypeRepository.delete(shiftType);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Page size must not exceed 100"
            );
        }
    }

    private void validateDuration(Integer durationMinutes) {
        if (durationMinutes == null || durationMinutes < 1) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "durationMinutes must be greater than 0"
            );
        }
        if (durationMinutes > 24 * 60) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "durationMinutes must not exceed 1440"
            );
        }
    }

    private String normalizeName(String name) {
        return name == null ? null : name.trim();
    }

    private String normalizeNullableText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
