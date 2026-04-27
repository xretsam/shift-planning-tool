package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.user.contract.dto.ContractResponse;
import org.springframework.stereotype.Component;

@Component
public class ContractMapper {

    public ContractResponse toResponse(Contract contract) {
        return ContractResponse.builder()
                .id(contract.getId())
                .userId(contract.getUser() != null ? contract.getUser().getId() : null)
                .userFullName(contract.getUser() != null ? contract.getUser().getFullName() : null)
                .contractType(contract.getContractType())
                .weeklyDays(contract.getWeeklyDays())
                .weeklyHours(contract.getWeeklyHours())
                .validFrom(contract.getValidFrom())
                .validTo(contract.getValidTo())
                .status(contract.getStatus())
                .createdAt(contract.getCreatedAt())
                .build();
    }
}