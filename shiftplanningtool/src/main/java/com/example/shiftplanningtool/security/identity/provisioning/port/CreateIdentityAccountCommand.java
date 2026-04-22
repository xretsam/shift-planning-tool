package com.example.shiftplanningtool.security.identity.provisioning.port;

public record CreateIdentityAccountCommand(
        String email,
        String username,
        String givenName,
        String familyName,
        boolean active,
        boolean sendActivationInvite
) {
}