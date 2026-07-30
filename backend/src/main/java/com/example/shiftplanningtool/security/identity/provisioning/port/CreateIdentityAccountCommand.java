package com.example.shiftplanningtool.security.identity.provisioning.port;

import java.util.Objects;

public record CreateIdentityAccountCommand(
        String email,
        String username,
        String givenName,
        String familyName,
        boolean active,
        IdentityAccountOnboarding onboarding
) {
    public CreateIdentityAccountCommand {
        Objects.requireNonNull(onboarding, "onboarding");
    }
}
