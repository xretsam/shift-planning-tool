package com.example.shiftplanningtool.security.identity.provisioning.service;

import com.example.shiftplanningtool.user.User;

public interface IdentityProvisioningService {

    void provisionIdentityAccount(User user);

    void activateIdentityAccount(User user);

    void deactivateIdentityAccount(User user);

    void terminateIdentitySessions(User user);

    void synchronizeIdentityAccount(User user);
}