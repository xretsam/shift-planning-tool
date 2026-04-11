package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentFilterRequest;
import org.springframework.data.jpa.domain.Specification;

public final class ShiftAssignmentSpecifications {

    private ShiftAssignmentSpecifications() {
    }

    public static Specification<ShiftAssignment> withFilters(ShiftAssignmentFilterRequest filter) {
        return Specification.where(hasShiftId(filter.getShiftId()))
                .and(hasAssignedUserId(filter.getAssignedUserId()))
                .and(hasDepartmentId(filter.getDepartmentId()))
                .and(hasStatus(filter.getStatus()))
                .and(dateOnOrAfter(filter.getDateFrom()))
                .and(dateOnOrBefore(filter.getDateTo()));
    }

    public static Specification<ShiftAssignment> hasShiftId(Long shiftId) {
        return (root, query, cb) -> {
            if (shiftId == null) {
                return null;
            }
            return cb.equal(root.get("shift").get("id"), shiftId);
        };
    }

    public static Specification<ShiftAssignment> hasAssignedUserId(Long assignedUserId) {
        return (root, query, cb) -> {
            if (assignedUserId == null) {
                return null;
            }
            return cb.equal(root.get("assignedUser").get("id"), assignedUserId);
        };
    }

    public static Specification<ShiftAssignment> hasDepartmentId(Long departmentId) {
        return (root, query, cb) -> {
            if (departmentId == null) {
                return null;
            }
            return cb.equal(root.get("shift").get("department").get("id"), departmentId);
        };
    }

    public static Specification<ShiftAssignment> hasStatus(ShiftAssignmentStatus status) {
        return (root, query, cb) -> {
            if (status == null) {
                return null;
            }
            return cb.equal(root.get("status"), status);
        };
    }

    public static Specification<ShiftAssignment> dateOnOrAfter(java.time.LocalDate dateFrom) {
        return (root, query, cb) -> {
            if (dateFrom == null) {
                return null;
            }
            return cb.greaterThanOrEqualTo(root.get("shift").get("date"), dateFrom);
        };
    }

    public static Specification<ShiftAssignment> dateOnOrBefore(java.time.LocalDate dateTo) {
        return (root, query, cb) -> {
            if (dateTo == null) {
                return null;
            }
            return cb.lessThanOrEqualTo(root.get("shift").get("date"), dateTo);
        };
    }
}