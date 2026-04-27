package com.example.shiftplanningtool.user.contract.dto;

import com.example.shiftplanningtool.user.contract.ContractStatus;
import com.example.shiftplanningtool.user.contract.ContractType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class CreateContractRequest {

    @NotNull
    private Long userId;

    @NotNull
    private ContractType contractType;

    @NotNull
    @Min(1)
    @Max(7)
    private Integer weeklyDays;

    @NotNull
    @Min(1)
    @Max(168)
    private Integer weeklyHours;

    @NotNull
    private LocalDate validFrom;

    @NotNull
    private LocalDate validTo;

    private ContractStatus status;
}