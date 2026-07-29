package com.example.shiftplanningtool.initialization.seed.defaults;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DefaultDataInitializer {

    private final RoleSeeder roleSeeder;
    private final DepartmentSeeder departmentSeeder;
    private final ShiftTypeSeeder shiftTypeSeeder;
    private final PermissionSeeder permissionSeeder;

    public void initialize() {
        roleSeeder.seed();
        departmentSeeder.seed();
        shiftTypeSeeder.seed();
        permissionSeeder.seed();
    }
}