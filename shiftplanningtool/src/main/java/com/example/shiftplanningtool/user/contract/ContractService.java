package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.dto.ContractFilterRequest;
import com.example.shiftplanningtool.user.contract.dto.ContractResponse;
import com.example.shiftplanningtool.user.contract.dto.CreateContractRequest;
import com.example.shiftplanningtool.user.contract.dto.UpdateContractRequest;
import com.example.shiftplanningtool.user.contract.event.ContractChangedEvent;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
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
    private final ApplicationEventPublisher eventPublisher;

    public ContractResponse createContract(CreateContractRequest request) {
        validateDateRange(request.getValidFrom(), request.getValidTo());

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "User", "id", request.getUserId()
                ));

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

        Contract saved = contractRepository.save(contract);

        eventPublisher.publishEvent(new ContractChangedEvent(saved.getId(), saved.getUser().getId()));

        return contractMapper.toResponse(saved);
    }

    public ContractResponse updateContract(Long contractId, UpdateContractRequest request) {
        Contract existing = contractRepository.findById(contractId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Contract", "id", contractId
                ));

        ContractType contractType = request.getContractType() != null
                ? request.getContractType()
                : existing.getContractType();

        Integer weeklyDays = request.getWeeklyDays() != null
                ? request.getWeeklyDays()
                : existing.getWeeklyDays();

        Integer weeklyHours = request.getWeeklyHours() != null
                ? request.getWeeklyHours()
                : existing.getWeeklyHours();

        LocalDate validFrom = request.getValidFrom() != null
                ? request.getValidFrom()
                : existing.getValidFrom();

        LocalDate validTo = request.getValidTo() != null
                ? request.getValidTo()
                : existing.getValidTo();

        ContractStatus status = request.getStatus() != null
                ? request.getStatus()
                : existing.getStatus();

        validateDateRange(validFrom, validTo);

        if (status == ContractStatus.ACTIVE) {
            ensureNoActiveOverlapExcludingContract(
                    existing.getUser().getId(),
                    validFrom,
                    validTo,
                    existing.getId()
            );
        }

        existing.update(
                contractType,
                weeklyDays,
                weeklyHours,
                validFrom,
                validTo,
                status
        );

        Contract updated = contractRepository.save(existing);

        eventPublisher.publishEvent(new ContractChangedEvent(updated.getId(), updated.getUser().getId()));

        return contractMapper.toResponse(updated);
    }

    public ContractResponse getContractById(Long contractId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Contract", "id", contractId
                ));
        return contractMapper.toResponse(contract);
    }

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

    public ContractResponse getActiveContract(Long userId, LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();

        Contract contract = contractRepository
                .findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                        userId,
                        ContractStatus.ACTIVE,
                        targetDate,
                        targetDate
                )
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Contract",
                        "activeForUserIdAtDate",
                        "userId=" + userId + ", date=" + targetDate
                ));

        return contractMapper.toResponse(contract);
    }

    public void deleteContract(Long contractId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Contract", "id", contractId
                ));

        Long userId = contract.getUser().getId();
        Long deletedContractId = contract.getId();

        contractRepository.delete(contract);

        eventPublisher.publishEvent(new ContractChangedEvent(deletedContractId, userId));
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Page size must not exceed 100"
            );
        }
    }

    private void validateDateRange(LocalDate validFrom, LocalDate validTo) {
        if (validFrom == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "validFrom must not be null"
            );
        }
        if (validTo == null) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "validTo must not be null"
            );
        }
        if (validTo.isBefore(validFrom)) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "validTo must not be before validFrom"
            );
        }
    }

    private void ensureNoActiveOverlap(Long userId, LocalDate from, LocalDate to) {
        List<Contract> overlaps = contractRepository.findOverlappingContracts(
                userId,
                ContractStatus.ACTIVE,
                from,
                to
        );

        if (!overlaps.isEmpty()) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "User already has an overlapping active contract"
            );
        }
    }

    private void ensureNoActiveOverlapExcludingContract(Long userId, LocalDate from, LocalDate to, Long excludedId) {
        List<Contract> overlaps = contractRepository.findOverlappingContractsExcludingId(
                userId,
                ContractStatus.ACTIVE,
                from,
                to,
                excludedId
        );

        if (!overlaps.isEmpty()) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "User already has an overlapping active contract"
            );
        }
    }
}