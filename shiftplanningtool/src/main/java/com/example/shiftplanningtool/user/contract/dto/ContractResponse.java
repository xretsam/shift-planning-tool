package com.example.shiftplanningtool.user.contract.dto;

import com.example.shiftplanningtool.user.contract.ContractStatus;
import com.example.shiftplanningtool.user.contract.ContractType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Builder
public class ContractResponse {

    private Long id;

    private Long userId;
    private String userFullName;

    private ContractType contractType;
    private Integer weeklyDays;
    private Integer weeklyHours;

    private LocalDate validFrom;
    private LocalDate validTo;

    private ContractStatus status;
    private LocalDateTime createdAt;
}