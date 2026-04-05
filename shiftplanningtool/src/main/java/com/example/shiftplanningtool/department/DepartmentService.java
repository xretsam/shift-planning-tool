package com.example.shiftplanningtool.department;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.dto.CreateDepartmentRequest;
import com.example.shiftplanningtool.department.dto.DepartmentFilterRequest;
import com.example.shiftplanningtool.department.dto.DepartmentResponse;
import com.example.shiftplanningtool.department.dto.UpdateDepartmentRequest;
import com.example.shiftplanningtool.exception.domain.DuplicateEntityException;
import com.example.shiftplanningtool.exception.domain.EntityNotFoundException;
import com.example.shiftplanningtool.exception.validation.ValidationException;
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

    @Transactional
    public DepartmentResponse createDepartment(CreateDepartmentRequest request) {
        String normalizedName = normalizeName(request.getName());

        if (departmentRepository.existsByNameIgnoreCase(normalizedName)) {
            throw new DuplicateEntityException("Department", "name", normalizedName);
        }

        Department department = Department.builder()
                .name(normalizedName)
                .build();

        Department savedDepartment = departmentRepository.save(department);
        return departmentMapper.toResponse(savedDepartment);
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long departmentId, UpdateDepartmentRequest request) {
        Department existingDepartment = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new EntityNotFoundException("Department", "id", departmentId));

        if (request.getName() != null) {
            String normalizedName = normalizeName(request.getName());

            if (!existingDepartment.getName().equalsIgnoreCase(normalizedName)
                    && departmentRepository.existsByNameIgnoreCase(normalizedName)) {
                throw new DuplicateEntityException("Department", "name", normalizedName);
            }

            existingDepartment.setName(normalizedName);
        }

        Department updatedDepartment = departmentRepository.save(existingDepartment);
        return departmentMapper.toResponse(updatedDepartment);
    }

    @Transactional
    public DepartmentResponse getDepartmentById(Long departmentId) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new EntityNotFoundException("Department", "id", departmentId));
        return departmentMapper.toResponse(department);
    }

    @Transactional
    public PageResponse<DepartmentResponse> getDepartments(
            DepartmentFilterRequest filter,
            Pageable pageable
    ) {
        validatePageable(pageable);

        var page = departmentRepository.findAll(
                        DepartmentSpecifications.withFilters(filter),
                        pageable
                )
                .map(departmentMapper::toResponse);

        return PageResponse.from(page);
    }

    @Transactional
    public void deleteDepartment(Long departmentId) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new EntityNotFoundException("Department", "id", departmentId));

        if (userRepository.existsByDepartmentId(departmentId)) {
            throw new ValidationException("Cannot delete department that still has assigned users");
        }

        departmentRepository.delete(department);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw new ValidationException("Page size must not exceed 100");
        }
    }

    private String normalizeName(String name) {
        return name == null ? null : name.trim();
    }
}