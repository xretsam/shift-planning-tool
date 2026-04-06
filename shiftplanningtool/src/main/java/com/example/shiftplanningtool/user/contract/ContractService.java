package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.domain.EntityNotFoundException;
import com.example.shiftplanningtool.exception.validation.ValidationException;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.dto.ContractFilterRequest;
import com.example.shiftplanningtool.user.contract.dto.ContractResponse;
import com.example.shiftplanningtool.user.contract.dto.CreateContractRequest;
import com.example.shiftplanningtool.user.contract.dto.UpdateContractRequest;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ContractService {

    private final ContractRepository contractRepository;
    private final UserRepository userRepository;
    private final ContractMapper contractMapper;

    @Transactional
    public ContractResponse createContract(CreateContractRequest request) {
        validateDateRange(request.getValidFrom(), request.getValidTo());

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new EntityNotFoundException("User", "id", request.getUserId()));

        ContractStatus status = request.getStatus() != null ? request.getStatus() : ContractStatus.DRAFT;

        if (status == ContractStatus.ACTIVE) {
            ensureNoActiveOverlap(user.getId(), request.getValidFrom(), request.getValidTo());
        }

        Contract contract = new Contract(
                user,
                request.getContractType(),
                request.getWeeklyDays(),
                request.getWeeklyHours(),
                request.getValidFrom(),
                request.getValidTo()
        );
        contract.setStatus(status);

        Contract savedContract = contractRepository.save(contract);
        return contractMapper.toResponse(savedContract);
    }

    @Transactional
    public ContractResponse updateContract(Long contractId, UpdateContractRequest request) {
        Contract existingContract = contractRepository.findById(contractId)
                .orElseThrow(() -> new EntityNotFoundException("Contract", "id", contractId));

        ContractType contractType = request.getContractType() != null
                ? request.getContractType()
                : existingContract.getContractType();

        Integer weeklyDays = request.getWeeklyDays() != null
                ? request.getWeeklyDays()
                : existingContract.getWeeklyDays();

        Integer weeklyHours = request.getWeeklyHours() != null
                ? request.getWeeklyHours()
                : existingContract.getWeeklyHours();

        LocalDate validFrom = request.getValidFrom() != null
                ? request.getValidFrom()
                : existingContract.getValidFrom();

        LocalDate validTo = request.getValidTo() != null
                ? request.getValidTo()
                : existingContract.getValidTo();

        ContractStatus status = request.getStatus() != null
                ? request.getStatus()
                : existingContract.getStatus();

        validateDateRange(validFrom, validTo);

        if (status == ContractStatus.ACTIVE) {
            ensureNoActiveOverlapExcludingContract(
                    existingContract.getUser().getId(),
                    validFrom,
                    validTo,
                    existingContract.getId()
            );
        }

        applyUpdate(existingContract, contractType, weeklyDays, weeklyHours, validFrom, validTo, status);

        Contract updatedContract = contractRepository.save(existingContract);
        return contractMapper.toResponse(updatedContract);
    }

    @Transactional
    public ContractResponse getContractById(Long contractId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new EntityNotFoundException("Contract", "id", contractId));
        return contractMapper.toResponse(contract);
    }

    @Transactional
    public PageResponse<ContractResponse> getContracts(
            ContractFilterRequest filter,
            Pageable pageable
    ) {
        validatePageable(pageable);

        var page = contractRepository.findAll(
                        ContractSpecifications.withFilters(filter),
                        pageable
                )
                .map(contractMapper::toResponse);

        return PageResponse.from(page);
    }

    @Transactional
    public ContractResponse getActiveContract(Long userId, LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();

        Contract contract = contractRepository
                .findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                        userId,
                        ContractStatus.ACTIVE,
                        targetDate,
                        targetDate
                )
                .orElseThrow(() -> new EntityNotFoundException("Contract", "id", userId));
//                .orElseThrow(() -> new EntityNotFoundException("Active contract not found for userId=" + userId + " at date=" + targetDate));

        return contractMapper.toResponse(contract);
    }

    @Transactional
    public void deleteContract(Long contractId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new EntityNotFoundException("Contract", "id", contractId));

        contractRepository.delete(contract);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw new ValidationException("Page size must not exceed 100");
        }
    }

    private void validateDateRange(LocalDate validFrom, LocalDate validTo) {
        if (validFrom == null) {
            throw new ValidationException("validFrom must not be null");
        }
        if (validTo == null) {
            throw new ValidationException("validTo must not be null");
        }
        if (validTo.isBefore(validFrom)) {
            throw new ValidationException("validTo must not be before validFrom");
        }
    }

    private void ensureNoActiveOverlap(Long userId, LocalDate from, LocalDate to) {
        List<Contract> overlappingContracts = contractRepository.findOverlappingContracts(
                userId,
                ContractStatus.ACTIVE,
                from,
                to
        );

        if (!overlappingContracts.isEmpty()) {
            throw new ValidationException("User already has an overlapping active contract");
        }
    }

    private void ensureNoActiveOverlapExcludingContract(Long userId, LocalDate from, LocalDate to, Long excludedId) {
        List<Contract> overlappingContracts = contractRepository.findOverlappingContractsExcludingId(
                userId,
                ContractStatus.ACTIVE,
                from,
                to,
                excludedId
        );

        if (!overlappingContracts.isEmpty()) {
            throw new ValidationException("User already has an overlapping active contract");
        }
    }

    private void applyUpdate(
            Contract contract,
            ContractType contractType,
            Integer weeklyDays,
            Integer weeklyHours,
            LocalDate validFrom,
            LocalDate validTo,
            ContractStatus status
    ) {
        setField(contract::setContractType, contractType);
        setField(contract::setWeeklyDays, weeklyDays);
        setField(contract::setWeeklyHours, weeklyHours);
        setField(contract::setValidFrom, validFrom);
        setField(contract::setValidTo, validTo);
        setField(contract::setStatus, status);
    }

    private <T> void setField(java.util.function.Consumer<T> setter, T value) {
        setter.accept(value);
    }
}