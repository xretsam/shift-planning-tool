package com.example.shiftplanningtool.department;

import com.example.shiftplanningtool.department.dto.DepartmentFilterRequest;
import org.springframework.data.jpa.domain.Specification;

public final class DepartmentSpecifications {

    private DepartmentSpecifications() {
    }

    public static Specification<Department> withFilters(DepartmentFilterRequest filter) {
        return Specification.where(nameContains(filter.getName()));
    }

    public static Specification<Department> nameContains(String name) {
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
}