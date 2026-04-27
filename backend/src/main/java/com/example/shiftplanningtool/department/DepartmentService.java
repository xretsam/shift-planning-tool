package com.example.shiftplanningtool.department;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.dto.CreateDepartmentRequest;
import com.example.shiftplanningtool.department.dto.DepartmentFilterRequest;
import com.example.shiftplanningtool.department.dto.DepartmentResponse;
import com.example.shiftplanningtool.department.dto.UpdateDepartmentRequest;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.user.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Transactional
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final DepartmentMapper departmentMapper;
    private final UserRepository userRepository;
    private final AuthorizationService authorizationService;

    public DepartmentResponse createDepartment(CreateDepartmentRequest request) {
        authorizationService.requirePermission(Permission.DEPARTMENT_EDIT);

        String normalizedName = normalizeName(request.getName());

        if (departmentRepository.existsByNameIgnoreCase(normalizedName)) {
            throw ApplicationException.duplicateEntity("Department", "name", normalizedName);
        }

        Department department = Department.builder()
                .name(normalizedName)
                .build();

        Department savedDepartment = departmentRepository.save(department);
        return departmentMapper.toResponse(savedDepartment);
    }

    public DepartmentResponse updateDepartment(Long departmentId, UpdateDepartmentRequest request) {
        authorizationService.requirePermission(Permission.DEPARTMENT_EDIT);

        Department existingDepartment = departmentRepository.findById(departmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Department", "id", departmentId));

        if (request.getName() != null) {
            String normalizedName = normalizeName(request.getName());

            if (!existingDepartment.getName().equalsIgnoreCase(normalizedName)
                    && departmentRepository.existsByNameIgnoreCase(normalizedName)) {
                throw ApplicationException.duplicateEntity("Department", "name", normalizedName);
            }

            existingDepartment.setName(normalizedName);
        }

        Department updatedDepartment = departmentRepository.save(existingDepartment);
        return departmentMapper.toResponse(updatedDepartment);
    }

    public DepartmentResponse getDepartmentById(Long departmentId) {
        authorizationService.requirePermission(Permission.DEPARTMENT_VIEW);

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Department", "id", departmentId));
        return departmentMapper.toResponse(department);
    }

    public PageResponse<DepartmentResponse> getDepartments(
            DepartmentFilterRequest filter,
            Pageable pageable
    ) {
        authorizationService.requirePermission(Permission.DEPARTMENT_VIEW);

        validatePageable(pageable);

        var page = departmentRepository.findAll(
                        DepartmentSpecifications.withFilters(filter),
                        pageable
                )
                .map(departmentMapper::toResponse);

        return PageResponse.from(page);
    }

    public void deleteDepartment(Long departmentId) {
        authorizationService.requirePermission(Permission.DEPARTMENT_EDIT);

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Department", "id", departmentId));

        if (userRepository.existsByDepartmentId(departmentId)) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Cannot delete department that still has assigned users"
            );
        }

        departmentRepository.delete(department);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Page size must not exceed 100"
            );
        }
    }

    private String normalizeName(String name) {
        return name == null ? null : name.trim();
    }
}