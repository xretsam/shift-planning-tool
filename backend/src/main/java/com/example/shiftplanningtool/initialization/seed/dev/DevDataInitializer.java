package com.example.shiftplanningtool.initialization.seed.dev;

import com.example.shiftplanningtool.initialization.ApplicationInitializationTask;
import com.example.shiftplanningtool.initialization.InitializationProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Profile("dev-data")
@Component
@Order(100)
@RequiredArgsConstructor
public class DevDataInitializer implements ApplicationInitializationTask {

    public static final String KEY = "DEV_SAMPLE_DATA_V1";

    private final InitializationProperties properties;
    private final DevDepartmentSeeder devDepartmentSeeder;
    private final DevShiftTypeSeeder devShiftTypeSeeder;
    private final DevUserSeeder devUserSeeder;
    private final DevContractSeeder devContractSeeder;
    private final DevShiftSeeder devShiftSeeder;
    private final DevAssignmentSeeder devAssignmentSeeder;

    @Override
    public String key() {
        return KEY;
    }

    @Override
    public boolean isEnabled() {
        return properties.isDevDataEnabled();
    }

    @Override
    public void initialize() {
        devDepartmentSeeder.seed();
        devShiftTypeSeeder.seed();
        devUserSeeder.seed();
        devContractSeeder.seed();
        devShiftSeeder.seed();
        devAssignmentSeeder.seed();
    }
}
