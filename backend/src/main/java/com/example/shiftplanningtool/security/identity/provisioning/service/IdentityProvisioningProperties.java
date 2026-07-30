package com.example.shiftplanningtool.security.identity.provisioning.service;

import com.example.shiftplanningtool.security.identity.provisioning.port.IdentityAccountOnboarding;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.validation.annotation.Validated;

@Getter
@Setter
@Validated
@Component
@ConfigurationProperties(prefix = "app.identity-provisioning")
public class IdentityProvisioningProperties {

    @NotNull
    private OnboardingMode onboardingMode = OnboardingMode.EMAIL_INVITATION;

    private String initialPassword;
    private boolean initialPasswordTemporary = true;
    private boolean emailVerified = false;

    public IdentityAccountOnboarding createOnboarding() {
        return switch (onboardingMode) {
            case EMAIL_INVITATION -> new IdentityAccountOnboarding.EmailInvitation();
            case INITIAL_PASSWORD -> new IdentityAccountOnboarding.InitialPassword(
                    initialPassword,
                    initialPasswordTemporary,
                    emailVerified
            );
            case NONE -> new IdentityAccountOnboarding.None();
        };
    }

    @AssertTrue(message = "app.identity-provisioning.initial-password must be set when onboarding-mode=INITIAL_PASSWORD")
    public boolean isInitialPasswordConfigurationValid() {
        return onboardingMode != OnboardingMode.INITIAL_PASSWORD
                || (initialPassword != null && !initialPassword.isBlank());
    }

    public enum OnboardingMode {
        EMAIL_INVITATION,
        INITIAL_PASSWORD,
        NONE
    }
}
