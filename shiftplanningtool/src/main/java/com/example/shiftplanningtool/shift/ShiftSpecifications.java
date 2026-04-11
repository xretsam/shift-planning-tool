package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.shift.dto.ShiftFilterRequest;
import org.springframework.data.jpa.domain.Specification;

public final class ShiftSpecifications {

    private ShiftSpecifications() {
    }

    public static Specification<Shift> withFilters(ShiftFilterRequest filter) {
        return Specification.where(hasDepartmentId(filter.getDepartmentId()))
                .and(hasShiftTypeId(filter.getShiftTypeId()))
                .and(hasStatus(filter.getStatus()))
                .and(dateOnOrAfter(filter.getDateFrom()))
                .and(dateOnOrBefore(filter.getDateTo()));
    }

    public static Specification<Shift> hasDepartmentId(Long departmentId) {
        return (root, query, cb) -> {
            if (departmentId == null) {
                return null;
            }
            return cb.equal(root.get("department").get("id"), departmentId);
        };
    }

    public static Specification<Shift> hasShiftTypeId(Long shiftTypeId) {
        return (root, query, cb) -> {
            if (shiftTypeId == null) {
                return null;
            }
            return cb.equal(root.get("shiftType").get("id"), shiftTypeId);
        };
    }

    public static Specification<Shift> hasStatus(ShiftStatus status) {
        return (root, query, cb) -> {
            if (status == null) {
                return null;
            }
            return cb.equal(root.get("status"), status);
        };
    }

    public static Specification<Shift> dateOnOrAfter(java.time.LocalDate dateFrom) {
        return (root, query, cb) -> {
            if (dateFrom == null) {
                return null;
            }
            return cb.greaterThanOrEqualTo(root.get("date"), dateFrom);
        };
    }

    public static Specification<Shift> dateOnOrBefore(java.time.LocalDate dateTo) {
        return (root, query, cb) -> {
            if (dateTo == null) {
                return null;
            }
            return cb.lessThanOrEqualTo(root.get("date"), dateTo);
        };
    }
}