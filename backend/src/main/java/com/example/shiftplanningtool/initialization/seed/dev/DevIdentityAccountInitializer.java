package com.example.shiftplanningtool.initialization.seed.dev;

import com.example.shiftplanningtool.initialization.ApplicationInitializationTask;
import com.example.shiftplanningtool.initialization.InitializationProperties;
import com.example.shiftplanningtool.security.identity.provisioning.service.IdentityProvisioningService;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

import static com.example.shiftplanningtool.initialization.seed.dev.DevUserSeeder.LOGISTICS_CAROL_EMAIL;
import static com.example.shiftplanningtool.initialization.seed.dev.DevUserSeeder.LOGISTICS_HEAD_EMAIL;
import static com.example.shiftplanningtool.initialization.seed.dev.DevUserSeeder.OPERATIONS_ALICE_EMAIL;
import static com.example.shiftplanningtool.initialization.seed.dev.DevUserSeeder.OPERATIONS_BOB_EMAIL;
import static com.example.shiftplanningtool.initialization.seed.dev.DevUserSeeder.OPERATIONS_HEAD_EMAIL;

@Component
@Profile("dev-data & keycloak-idp")
@Order(110)
@RequiredArgsConstructor
public class DevIdentityAccountInitializer implements ApplicationInitializationTask {

    public static final String KEY = "DEV_IDENTITY_ACCOUNTS_V1";

    private final InitializationProperties initializationProperties;
    private final UserRepository userRepository;
    private final IdentityProvisioningService identityProvisioningService;

    @Override
    public String key() {
        return KEY;
    }

    @Override
    public boolean isEnabled() {
        return initializationProperties.isDevDataEnabled()
                && initializationProperties.isDevIdentityEnabled();
    }

    @Override
    public void initialize() {
        List<String> emails = new ArrayList<>(List.of(
                OPERATIONS_HEAD_EMAIL,
                OPERATIONS_ALICE_EMAIL,
                OPERATIONS_BOB_EMAIL,
                LOGISTICS_HEAD_EMAIL,
                LOGISTICS_CAROL_EMAIL
        ));

        if (initializationProperties.isSystemAdminEnabled()) {
            emails.add(initializationProperties.getSystemAdmin().getEmail());
        }

        for (String email : emails) {
            User user = userRepository.findByEmailIgnoreCase(email)
                    .orElseThrow(() -> new IllegalStateException(
                            "Cannot provision missing dev user: " + email
                    ));

            identityProvisioningService.provisionIdentityAccount(user);
        }
    }
}
