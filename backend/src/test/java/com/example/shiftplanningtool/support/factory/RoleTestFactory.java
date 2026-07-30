package com.example.shiftplanningtool.support.factory;

import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.security.role.Role;

import java.util.HashSet;
import java.util.Set;

public final class RoleTestFactory {

    private RoleTestFactory() {
    }

    public static Role role(String name) {
        Role role = new Role();
        role.setName(name);
        role.setDescription(name + " description");
        role.setManagementLevel(1);
        role.setMaxAssignableRoleLevel(1);
        role.setSystemManaged(false);
        role.setPermissions(new HashSet<>());
        return role;
    }

    public static Role role(
            String name,
            int managementLevel,
            int maxAssignableRoleLevel,
            Set<Permission> permissions
    ) {
        Role role = new Role();
        role.setName(name);
        role.setDescription(name + " description");
        role.setManagementLevel(managementLevel);
        role.setMaxAssignableRoleLevel(maxAssignableRoleLevel);
        role.setSystemManaged(false);
        role.setPermissions(new HashSet<>(permissions));
        return role;
    }

    public static Role adminRole() {
        return role(
                "ADMIN",
                100,
                100,
                Set.of(Permission.SYSTEM_ADMIN, Permission.USER_VIEW, Permission.SHIFT_EDIT)
        );
    }

    public static Role managerRole() {
        return role(
                "MANAGER",
                50,
                20,
                Set.of(Permission.USER_VIEW, Permission.SHIFT_VIEW, Permission.SHIFT_ASSIGN, Permission.SHIFT_EDIT)
        );
    }

    public static Role employeeRole() {
        return role(
                "EMPLOYEE",
                1,
                0,
                Set.of(Permission.SHIFT_VIEW)
        );
    }
}