package com.example.shiftplanningtool.user.contract.event;

public record ContractChangedEvent(
        Long contractId,
        Long userId
) {
}