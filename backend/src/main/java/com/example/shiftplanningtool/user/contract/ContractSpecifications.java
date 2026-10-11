package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.user.contract.dto.ContractFilterRequest;
import org.springframework.data.jpa.domain.Specification;

public final class ContractSpecifications {

    private ContractSpecifications() {
    }

    public static Specification<Contract> withFilters(ContractFilterRequest filter) {
        return Specification.where(hasUserId(filter.getUserId()))
                .and(hasStatus(filter.getStatus()))
                .and(hasContractType(filter.getContractType()));
    }

    public static Specification<Contract> hasUserId(Long userId) {
        return (root, query, cb) -> {
            if (userId == null) {
                return null;
            }
            return cb.equal(root.get("user").get("id"), userId);
        };
    }

    public static Specification<Contract> hasDepartmentId(Long departmentId) {
        return (root, query, cb) -> cb.equal(root.get("user").get("department").get("id"), departmentId);
    }

    public static Specification<Contract> hasStatus(ContractStatus status) {
        return (root, query, cb) -> {
            if (status == null) {
                return null;
            }
            return cb.equal(root.get("status"), status);
        };
    }

    public static Specification<Contract> hasContractType(ContractType contractType) {
        return (root, query, cb) -> {
            if (contractType == null) {
                return null;
            }
            return cb.equal(root.get("contractType"), contractType);
        };
    }
}
