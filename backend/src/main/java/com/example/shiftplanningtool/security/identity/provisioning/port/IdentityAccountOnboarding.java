package com.example.shiftplanningtool.security.identity.provisioning.port;

/**
 * Provider-neutral description of how a newly provisioned identity account
 * becomes usable. Identity provider adapters translate this intent into their
 * own credential and required-action model.
 */
public sealed interface IdentityAccountOnboarding
        permits IdentityAccountOnboarding.EmailInvitation,
                IdentityAccountOnboarding.InitialPassword,
                IdentityAccountOnboarding.None {

    /**
     * Send an action email that asks the user to verify the email address and
     * choose a password.
     */
    record EmailInvitation() implements IdentityAccountOnboarding {
    }

    /**
     * Create an initial password without sending email. A temporary password
     * forces the user to replace it on first login.
     */
    record InitialPassword(
            String password,
            boolean temporary,
            boolean emailVerified
    ) implements IdentityAccountOnboarding {

        public InitialPassword {
            if (password == null || password.isBlank()) {
                throw new IllegalArgumentException("Initial identity password must not be blank");
            }
        }

        @Override
        public String toString() {
            return "InitialPassword[password=<redacted>, temporary=" + temporary
                    + ", emailVerified=" + emailVerified + "]";
        }
    }

    /**
     * Create the external account without credentials or an invitation. This
     * is useful when credentials are managed by another system.
     */
    record None() implements IdentityAccountOnboarding {
    }
}
