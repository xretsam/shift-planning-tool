package com.example.shiftplanningtool.support.factory;

import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.contract.Contract;
import com.example.shiftplanningtool.user.contract.ContractStatus;
import com.example.shiftplanningtool.user.contract.ContractType;

import java.time.LocalDate;

public final class ContractTestFactory {

    private ContractTestFactory() {
    }

    public static Contract draftContract(User user, LocalDate validFrom, LocalDate validTo) {
        Contract contract = new Contract(
                user,
                ContractType.FULL_TIME,
                5,
                40,
                validFrom,
                validTo
        );
        contract.setStatus(ContractStatus.DRAFT);
        return contract;
    }

    public static Contract activeContract(User user, LocalDate validFrom, LocalDate validTo) {
        Contract contract = new Contract(
                user,
                ContractType.FULL_TIME,
                5,
                40,
                validFrom,
                validTo
        );
        contract.setStatus(ContractStatus.ACTIVE);
        return contract;
    }

    public static Contract activePartTimeContract(User user, LocalDate validFrom, LocalDate validTo) {
        Contract contract = new Contract(
                user,
                ContractType.PART_TIME,
                5,
                20,
                validFrom,
                validTo
        );
        contract.setStatus(ContractStatus.ACTIVE);
        return contract;
    }

    public static Contract temporaryActiveContract(User user, LocalDate validFrom, LocalDate validTo) {
        Contract contract = new Contract(
                user,
                ContractType.TEMPORARY,
                5,
                40,
                validFrom,
                validTo
        );
        contract.setStatus(ContractStatus.ACTIVE);
        return contract;
    }

    public static Contract internActiveContract(User user, LocalDate validFrom, LocalDate validTo) {
        Contract contract = new Contract(
                user,
                ContractType.INTERN,
                5,
                20,
                validFrom,
                validTo
        );
        contract.setStatus(ContractStatus.ACTIVE);
        return contract;
    }

    public static Contract expiredContract(User user, LocalDate validFrom, LocalDate validTo) {
        Contract contract = new Contract(
                user,
                ContractType.FULL_TIME,
                5,
                40,
                validFrom,
                validTo
        );
        contract.setStatus(ContractStatus.EXPIRED);
        return contract;
    }

    public static Contract terminatedContract(User user, LocalDate validFrom, LocalDate validTo) {
        Contract contract = new Contract(
                user,
                ContractType.FULL_TIME,
                5,
                40,
                validFrom,
                validTo
        );
        contract.setStatus(ContractStatus.TERMINATED);
        return contract;
    }
}