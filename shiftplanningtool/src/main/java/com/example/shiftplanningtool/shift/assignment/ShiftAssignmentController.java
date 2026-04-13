package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.shift.assignment.dto.CreateShiftAssignmentRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentFilterRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shift-assignments")
@RequiredArgsConstructor
public class ShiftAssignmentController {

    private final ShiftAssignmentService shiftAssignmentService;

    @PostMapping
    public ShiftAssignmentResponse createAssignment(
            @Valid @RequestBody CreateShiftAssignmentRequest request
    ) {
        return shiftAssignmentService.createAssignment(request);
    }

    @GetMapping("/{assignmentId}")
    public ShiftAssignmentResponse getAssignmentById(@PathVariable Long assignmentId) {
        return shiftAssignmentService.getAssignmentById(assignmentId);
    }

    @GetMapping
    public PageResponse<ShiftAssignmentResponse> getAssignments(
            ShiftAssignmentFilterRequest filter,
            Pageable pageable
    ) {
        return shiftAssignmentService.getAssignments(filter, pageable);
    }

    @PatchMapping("/{assignmentId}/decline")
    public ShiftAssignmentResponse declineAssignment(
            @PathVariable Long assignmentId
    ) {
        return shiftAssignmentService.declineAssignment(assignmentId);
    }

    @PatchMapping("/{assignmentId}/cancel")
    public ShiftAssignmentResponse cancelAssignment(@PathVariable Long assignmentId) {
        return shiftAssignmentService.cancelAssignment(assignmentId);
    }
}