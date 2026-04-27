package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.shift.dto.CreateShiftRequest;
import com.example.shiftplanningtool.shift.dto.ShiftFilterRequest;
import com.example.shiftplanningtool.shift.dto.ShiftResponse;
import com.example.shiftplanningtool.shift.dto.UpdateShiftRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/shifts")
@RequiredArgsConstructor
public class ShiftController {

    private final ShiftService shiftService;

    @GetMapping
    public PageResponse<ShiftResponse> getShifts(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long shiftTypeId,
            @RequestParam(required = false) ShiftStatus status,
            @RequestParam(required = false) LocalDate dateFrom,
            @RequestParam(required = false) LocalDate dateTo,
            @PageableDefault(size = 20, sort = "date") Pageable pageable
    ) {
        ShiftFilterRequest filter = new ShiftFilterRequest();
        filter.setDepartmentId(departmentId);
        filter.setShiftTypeId(shiftTypeId);
        filter.setStatus(status);
        filter.setDateFrom(dateFrom);
        filter.setDateTo(dateTo);

        return shiftService.getShifts(filter, pageable);
    }

    @GetMapping("/{id}")
    public ShiftResponse getShiftById(@PathVariable Long id) {
        return shiftService.getShiftById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ShiftResponse createShift(@Valid @RequestBody CreateShiftRequest request) {
        return shiftService.createShift(request);
    }

    @PutMapping("/{id}")
    public ShiftResponse replaceShift(
            @PathVariable Long id,
            @Valid @RequestBody UpdateShiftRequest request
    ) {
        validatePutRequest(request);
        return shiftService.updateShift(id, request);
    }

    @PatchMapping("/{id}")
    public ShiftResponse patchShift(
            @PathVariable Long id,
            @Valid @RequestBody UpdateShiftRequest request
    ) {
        return shiftService.updateShift(id, request);
    }

    @PostMapping("/{id}/publish")
    public ShiftResponse publishShift(@PathVariable Long id) {
        return shiftService.publishShift(id);
    }

    @PostMapping("/{id}/cancel")
    public ShiftResponse cancelShift(@PathVariable Long id) {
        return shiftService.cancelShift(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteShift(@PathVariable Long id) {
        shiftService.deleteShift(id);
    }

    private void validatePutRequest(UpdateShiftRequest request) {
        if (request.getShiftTypeId() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "shiftTypeId is required for PUT"
            );
        }
        if (request.getDate() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "date is required for PUT"
            );
        }
        if (request.getRequiredWorkers() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "requiredWorkers is required for PUT"
            );
        }
    }
}