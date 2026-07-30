package com.example.shiftplanningtool.initialization.seed.defaults;

import com.example.shiftplanningtool.initialization.ApplicationInitializationTask;
import com.example.shiftplanningtool.initialization.InitializationProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(10)
@RequiredArgsConstructor
public class DefaultDataInitializer implements ApplicationInitializationTask {

    public static final String KEY = "DEFAULT_DATA_V1";

    private final InitializationProperties properties;
    private final RoleSeeder roleSeeder;
    private final DepartmentSeeder departmentSeeder;

    @Override
    public String key() {
        return KEY;
    }

    @Override
    public boolean isEnabled() {
        return properties.isDefaultDataEnabled();
    }

    @Override
    public void initialize() {
        roleSeeder.seed();
        departmentSeeder.seed();
    }
}
