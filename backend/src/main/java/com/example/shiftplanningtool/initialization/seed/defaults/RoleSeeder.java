package com.example.shiftplanningtool.initialization.seed.defaults;

import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.security.role.Role;
import com.example.shiftplanningtool.security.role.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.EnumSet;
import java.util.HashSet;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class RoleSeeder {

    public static final String SYSTEM_ADMIN = "SYSTEM_ADMIN";
    public static final String DEPARTMENT_HEAD = "DEPARTMENT_HEAD";
    public static final String EMPLOYEE = "EMPLOYEE";

    private final RoleRepository roleRepository;

    public void seed() {
        upsert(
                SYSTEM_ADMIN,
                "Built-in system administrator",
                100,
                100,
                true,
                EnumSet.allOf(Permission.class)
        );

        upsert(
                DEPARTMENT_HEAD,
                "Manages users and shift planning within one department",
                50,
                10,
                true,
                EnumSet.of(
                        Permission.USER_VIEW,
                        Permission.USER_CREATE,
                        Permission.USER_EDIT,
                        Permission.USER_ACTIVATE,
                        Permission.USER_DEACTIVATE,
                        Permission.ROLE_VIEW,
                        Permission.ROLE_ASSIGN,
                        Permission.DEPARTMENT_VIEW,
                        Permission.SHIFT_VIEW,
                        Permission.SHIFT_EDIT,
                        Permission.SHIFT_ASSIGN
                )
        );

        upsert(
                EMPLOYEE,
                "Regular employee with access to own profile and schedule",
                10,
                0,
                true,
                EnumSet.of(
                        Permission.USER_VIEW,
                        Permission.DEPARTMENT_VIEW,
                        Permission.SHIFT_VIEW
                )
        );
    }

    private void upsert(
            String name,
            String description,
            int managementLevel,
            int maxAssignableRoleLevel,
            boolean systemManaged,
            Set<Permission> permissions
    ) {
        Role role = roleRepository.findByNameIgnoreCase(name)
                .orElseGet(Role::new);

        role.setName(name);
        role.setDescription(description);
        role.setManagementLevel(managementLevel);
        role.setMaxAssignableRoleLevel(maxAssignableRoleLevel);
        role.setSystemManaged(systemManaged);
        role.setPermissions(new HashSet<>(permissions));

        roleRepository.save(role);
    }
}
