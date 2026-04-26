package com.example.shiftplanningtool.security.identity.provider.stub;

import com.example.shiftplanningtool.security.identity.provisioning.port.*;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.UUID;

@Component
@Profile({"dev-stub-idp", "test"})
public class StubIdentityProviderProvisioningAdapter implements IdentityProviderProvisioningPort {

    @Override
    public IdentityProviderUserAccount createUser(CreateIdentityAccountCommand command) {
        return new IdentityProviderUserAccount(
                "stub-idp-" + UUID.randomUUID(),
                command.email(),
                command.username(),
                command.active()
        );
    }

    @Override
    public void activateUser(String identityAccountId) {
    }

    @Override
    public void deactivateUser(String identityAccountId) {
    }

    @Override
    public void terminateSessions(String identityAccountId) {
    }

    @Override
    public Optional<IdentityProviderUserAccount> findByEmail(String email) {
        return Optional.empty();
    }

    @Override
    public void updateUser(String identityAccountId, UpdateIdentityAccountCommand command) {
    }
}