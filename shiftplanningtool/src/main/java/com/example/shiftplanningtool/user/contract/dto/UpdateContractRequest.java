package com.example.shiftplanningtool.user.contract.dto;

import com.example.shiftplanningtool.user.contract.ContractStatus;
import com.example.shiftplanningtool.user.contract.ContractType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class UpdateContractRequest {

    private ContractType contractType;

    @Min(1)
    @Max(7)
    private Integer weeklyDays;

    @Min(1)
    @Max(168)
    private Integer weeklyHours;

    private LocalDate validFrom;

    private LocalDate validTo;

    private ContractStatus status;
}