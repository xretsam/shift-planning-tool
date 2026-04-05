package com.example.shiftplanningtool.user;

import com.example.shiftplanningtool.security.role.Role;
import com.example.shiftplanningtool.user.dto.UserFilterRequest;
import jakarta.persistence.criteria.Join;
import org.springframework.data.jpa.domain.Specification;

public final class UserSpecifications {

    private UserSpecifications() {
    }

    public static Specification<User> withFilters(UserFilterRequest filter) {
        return Specification.where(fullNameContains(filter.getFullName()))
                .and(hasDepartmentId(filter.getDepartmentId()))
                .and(emailContains(filter.getEmail()))
                .and(hasPersonnelId(filter.getPersonnelId()))
                .and(hasActive(filter.getActive()))
                .and(hasPreferredLanguage(filter.getPreferredLanguage()))
                .and(hasRoleName(filter.getRoleName()));
    }

    public static Specification<User> fullNameContains(String fullName) {
        return (root, query, cb) -> {
            if (fullName == null || fullName.isBlank()) {
                return null;
            }
            return cb.like(
                    cb.lower(root.get("fullName")),
                    "%" + fullName.trim().toLowerCase() + "%"
            );
        };
    }

    public static Specification<User> hasDepartmentId(Long departmentId) {
        return (root, query, cb) -> {
            if (departmentId == null) {
                return null;
            }
            return cb.equal(root.get("department").get("id"), departmentId);
        };
    }

    public static Specification<User> emailContains(String email) {
        return (root, query, cb) -> {
            if (email == null || email.isBlank()) {
                return null;
            }
            return cb.like(
                    cb.lower(root.get("email")),
                    "%" + email.trim().toLowerCase() + "%"
            );
        };
    }

    public static Specification<User> hasPersonnelId(Integer personnelId) {
        return (root, query, cb) -> {
            if (personnelId == null) {
                return null;
            }
            return cb.equal(root.get("personnelId"), personnelId);
        };
    }

    public static Specification<User> hasActive(Boolean active) {
        return (root, query, cb) -> {
            if (active == null) {
                return null;
            }
            return cb.equal(root.get("active"), active);
        };
    }

    public static Specification<User> hasPreferredLanguage(String preferredLanguage) {
        return (root, query, cb) -> {
            if (preferredLanguage == null || preferredLanguage.isBlank()) {
                return null;
            }
            return cb.equal(
                    cb.lower(root.get("preferredLanguage")),
                    preferredLanguage.trim().toLowerCase()
            );
        };
    }

    public static Specification<User> hasRoleName(String roleName) {
        return (root, query, cb) -> {
            if (roleName == null || roleName.isBlank()) {
                return null;
            }

            query.distinct(true);
            Join<User, Role> rolesJoin = root.join("roles");
            return cb.equal(
                    cb.lower(rolesJoin.get("name")),
                    roleName.trim().toLowerCase()
            );
        };
    }
}