package com.example.shiftplanningtool.department;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.dto.CreateDepartmentRequest;
import com.example.shiftplanningtool.department.dto.DepartmentFilterRequest;
import com.example.shiftplanningtool.department.dto.DepartmentResponse;
import com.example.shiftplanningtool.department.dto.UpdateDepartmentRequest;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/departments")
@RequiredArgsConstructor
public class DepartmentController {

    private final DepartmentService departmentService;

    @GetMapping
    public PageResponse<DepartmentResponse> getDepartments(
            @RequestParam(required = false) String name,
            @PageableDefault(size = 20, sort = "name") Pageable pageable
    ) {
        DepartmentFilterRequest filter = new DepartmentFilterRequest();
        filter.setName(name);

        return departmentService.getDepartments(filter, pageable);
    }

    @GetMapping("/{id}")
    public DepartmentResponse getDepartmentById(@PathVariable Long id) {
        return departmentService.getDepartmentById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DepartmentResponse createDepartment(
            @Valid @RequestBody CreateDepartmentRequest request
    ) {
        return departmentService.createDepartment(request);
    }

    @PutMapping("/{id}")
    public DepartmentResponse replaceDepartment(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDepartmentRequest request
    ) {
        validatePutRequest(request);
        return departmentService.updateDepartment(id, request);
    }

    @PatchMapping("/{id}")
    public DepartmentResponse patchDepartment(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDepartmentRequest request
    ) {
        return departmentService.updateDepartment(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDepartment(@PathVariable Long id) {
        departmentService.deleteDepartment(id);
    }

    private void validatePutRequest(UpdateDepartmentRequest request) {
        if (request.getName() == null || request.getName().isBlank()) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "Department name cannot be empty");
        }
    }
}