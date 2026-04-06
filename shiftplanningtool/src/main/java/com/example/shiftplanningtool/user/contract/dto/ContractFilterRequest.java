package com.example.shiftplanningtool.user.contract.dto;

import com.example.shiftplanningtool.user.contract.ContractStatus;
import com.example.shiftplanningtool.user.contract.ContractType;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ContractFilterRequest {
    private Long userId;
    private ContractStatus status;
    private ContractType contractType;
}