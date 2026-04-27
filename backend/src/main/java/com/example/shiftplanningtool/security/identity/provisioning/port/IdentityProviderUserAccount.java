package com.example.shiftplanningtool.security.identity.provisioning.port;

public record IdentityProviderUserAccount(
        String accountId,
        String email,
        String username,
        boolean active
) {
}