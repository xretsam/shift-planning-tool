package com.example.shiftplanningtool.security.identity.provisioning.port;

import java.util.Optional;

public interface IdentityProviderProvisioningPort {

    IdentityProviderUserAccount createUser(CreateIdentityAccountCommand command);

    void activateUser(String identityAccountId);

    void deactivateUser(String identityAccountId);

    void terminateSessions(String identityAccountId);

    Optional<IdentityProviderUserAccount> findByEmail(String email);

    void updateUser(String identityAccountId, UpdateIdentityAccountCommand command);
}