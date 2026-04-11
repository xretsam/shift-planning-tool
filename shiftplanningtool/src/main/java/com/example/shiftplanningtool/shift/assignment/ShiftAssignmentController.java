package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.shift.assignment.dto.CreateShiftAssignmentRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentFilterRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentResponse;
import com.example.shiftplanningtool.shift.assignment.dto.UpdateShiftAssignmentRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/shift-assignments")
@RequiredArgsConstructor
public class ShiftAssignmentController {

    private final ShiftAssignmentService shiftAssignmentService;

    @GetMapping
    public PageResponse<ShiftAssignmentResponse> getAssignments(
            @RequestParam(required = false) Long shiftId,
            @RequestParam(required = false) Long assignedUserId,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) ShiftAssignmentStatus status,
            @RequestParam(required = false) LocalDate dateFrom,
            @RequestParam(required = false) LocalDate dateTo,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        ShiftAssignmentFilterRequest filter = new ShiftAssignmentFilterRequest();
        filter.setShiftId(shiftId);
        filter.setAssignedUserId(assignedUserId);
        filter.setDepartmentId(departmentId);
        filter.setStatus(status);
        filter.setDateFrom(dateFrom);
        filter.setDateTo(dateTo);

        return shiftAssignmentService.getAssignments(filter, pageable);
    }

    @GetMapping("/{id}")
    public ShiftAssignmentResponse getAssignmentById(@PathVariable Long id) {
        return shiftAssignmentService.getAssignmentById(id);
    }

    @PostMapping
    public ShiftAssignmentResponse createAssignment(
            @Valid @RequestBody CreateShiftAssignmentRequest request
    ) {
        return shiftAssignmentService.createAssignment(request);
    }

    @PatchMapping("/{id}")
    public ShiftAssignmentResponse updateAssignment(
            @PathVariable Long id,
            @Valid @RequestBody UpdateShiftAssignmentRequest request
    ) {
        return shiftAssignmentService.updateAssignment(id, request);
    }

    @DeleteMapping("/{id}")
    public void deleteAssignment(@PathVariable Long id) {
        shiftAssignmentService.deleteAssignment(id);
    }
}