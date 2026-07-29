package com.example.shiftplanningtool.initialization.seed.dev;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Profile("dev-stub-idp")
@Component
@RequiredArgsConstructor
public class DevDataInitializer {

    private final DevUserSeeder devUserSeeder;
    private final DevContractSeeder devContractSeeder;
    private final DevShiftSeeder devShiftSeeder;
    private final DevAssignmentSeeder devAssignmentSeeder;

    public void initialize() {
        devUserSeeder.seed();
        devContractSeeder.seed();
        devShiftSeeder.seed();
        devAssignmentSeeder.seed();
    }
}