package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.user.contract.dto.ContractFilterRequest;
import com.example.shiftplanningtool.user.contract.dto.ContractResponse;
import com.example.shiftplanningtool.user.contract.dto.CreateContractRequest;
import com.example.shiftplanningtool.user.contract.dto.UpdateContractRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
public class ContractController {

    private final ContractService contractService;

    @GetMapping
    public PageResponse<ContractResponse> getContracts(
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) ContractStatus status,
            @RequestParam(required = false) ContractType contractType,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        ContractFilterRequest filter = new ContractFilterRequest();
        filter.setUserId(userId);
        filter.setStatus(status);
        filter.setContractType(contractType);

        return contractService.getContracts(filter, pageable);
    }

    @GetMapping("/{id}")
    public ContractResponse getContractById(@PathVariable Long id) {
        return contractService.getContractById(id);
    }

    @GetMapping("/active")
    public ContractResponse getActiveContract(
            @RequestParam Long userId,
            @RequestParam(required = false) LocalDate date
    ) {
        return contractService.getActiveContract(userId, date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContractResponse createContract(
            @Valid @RequestBody CreateContractRequest request
    ) {
        return contractService.createContract(request);
    }

    @PutMapping("/{id}")
    public ContractResponse replaceContract(
            @PathVariable Long id,
            @Valid @RequestBody UpdateContractRequest request
    ) {
        validatePutRequest(request);
        return contractService.updateContract(id, request);
    }

    @PatchMapping("/{id}")
    public ContractResponse patchContract(
            @PathVariable Long id,
            @Valid @RequestBody UpdateContractRequest request
    ) {
        return contractService.updateContract(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteContract(@PathVariable Long id) {
        contractService.deleteContract(id);
    }

    private void validatePutRequest(UpdateContractRequest request) {
        if (request.getContractType() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "contractType is required for PUT"
            );
        }
        if (request.getWeeklyDays() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "weeklyDays is required for PUT"
            );
        }
        if (request.getWeeklyHours() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "weeklyHours is required for PUT"
            );
        }
        if (request.getValidFrom() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "validFrom is required for PUT"
            );
        }
        if (request.getValidTo() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "validTo is required for PUT"
            );
        }
        if (request.getStatus() == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "status is required for PUT"
            );
        }
    }
}