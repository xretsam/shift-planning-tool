package com.example.shiftplanningtool.security.identity.provisioning.port;

public record UpdateIdentityAccountCommand(
        String email,
        String username,
        String givenName,
        String familyName,
        Boolean active
) {
}