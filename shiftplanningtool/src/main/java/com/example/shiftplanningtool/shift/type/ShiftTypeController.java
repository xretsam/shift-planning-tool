package com.example.shiftplanningtool.shift.type;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.shift.type.dto.CreateShiftTypeRequest;
import com.example.shiftplanningtool.shift.type.dto.ShiftTypeFilterRequest;
import com.example.shiftplanningtool.shift.type.dto.ShiftTypeResponse;
import com.example.shiftplanningtool.shift.type.dto.UpdateShiftTypeRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shift-types")
@RequiredArgsConstructor
public class ShiftTypeController {

    private final ShiftTypeService shiftTypeService;

    @GetMapping
    public PageResponse<ShiftTypeResponse> getShiftTypes(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "name") Pageable pageable
    ) {
        ShiftTypeFilterRequest filter = new ShiftTypeFilterRequest();
        filter.setDepartmentId(departmentId);
        filter.setName(name);
        filter.setActive(active);

        return shiftTypeService.getShiftTypes(filter, pageable);
    }

    @GetMapping("/{id}")
    public ShiftTypeResponse getShiftTypeById(@PathVariable Long id) {
        return shiftTypeService.getShiftTypeById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ShiftTypeResponse createShiftType(
            @Valid @RequestBody CreateShiftTypeRequest request
    ) {
        return shiftTypeService.createShiftType(request);
    }

    @PutMapping("/{id}")
    public ShiftTypeResponse replaceShiftType(
            @PathVariable Long id,
            @Valid @RequestBody UpdateShiftTypeRequest request
    ) {
        validatePutRequest(request);
        return shiftTypeService.updateShiftType(id, request);
    }

    @PatchMapping("/{id}")
    public ShiftTypeResponse patchShiftType(
            @PathVariable Long id,
            @Valid @RequestBody UpdateShiftTypeRequest request
    ) {
        return shiftTypeService.updateShiftType(id, request);
    }

    @PatchMapping("/{id}/activate")
    public ShiftTypeResponse activateShiftType(@PathVariable Long id) {
        return shiftTypeService.activateShiftType(id);
    }

    @PatchMapping("/{id}/deactivate")
    public ShiftTypeResponse deactivateShiftType(@PathVariable Long id) {
        return shiftTypeService.deactivateShiftType(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteShiftType(@PathVariable Long id) {
        shiftTypeService.deleteShiftType(id);
    }

    private void validatePutRequest(UpdateShiftTypeRequest request) {
        if (request.getName() == null || request.getName().isBlank()) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "name is required for PUT"
            );
        }
        if (request.getStartTime() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "startTime is required for PUT"
            );
        }
        if (request.getDurationMinutes() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "durationMinutes is required for PUT"
            );
        }
        if (request.getActive() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "active is required for PUT"
            );
        }
    }
}