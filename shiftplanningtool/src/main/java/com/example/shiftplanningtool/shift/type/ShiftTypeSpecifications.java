package com.example.shiftplanningtool.shift.type;

import com.example.shiftplanningtool.shift.type.dto.ShiftTypeFilterRequest;
import org.springframework.data.jpa.domain.Specification;

public final class ShiftTypeSpecifications {

    private ShiftTypeSpecifications() {
    }

    public static Specification<ShiftType> withFilters(ShiftTypeFilterRequest filter) {
        return Specification.where(hasDepartmentId(filter.getDepartmentId()))
                .and(nameContains(filter.getName()))
                .and(hasActive(filter.getActive()));
    }

    public static Specification<ShiftType> hasDepartmentId(Long departmentId) {
        return (root, query, cb) -> {
            if (departmentId == null) {
                return null;
            }
            return cb.equal(root.get("department").get("id"), departmentId);
        };
    }

    public static Specification<ShiftType> nameContains(String name) {
        return (root, query, cb) -> {
            if (name == null || name.isBlank()) {
                return null;
            }
            return cb.like(
                    cb.lower(root.get("name")),
                    "%" + name.trim().toLowerCase() + "%"
            );
        };
    }

    public static Specification<ShiftType> hasActive(Boolean active) {
        return (root, query, cb) -> {
            if (active == null) {
                return null;
            }
            return cb.equal(root.get("active"), active);
        };
    }
}