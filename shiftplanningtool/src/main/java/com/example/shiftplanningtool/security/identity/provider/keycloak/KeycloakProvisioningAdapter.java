package com.example.shiftplanningtool.security.identity.provider.keycloak;

import com.example.shiftplanningtool.security.identity.provisioning.port.CreateIdentityAccountCommand;
import com.example.shiftplanningtool.security.identity.provisioning.port.IdentityProviderProvisioningPort;
import com.example.shiftplanningtool.security.identity.provisioning.port.IdentityProviderUserAccount;
import com.example.shiftplanningtool.security.identity.provisioning.port.UpdateIdentityAccountCommand;
import jakarta.annotation.PostConstruct;
import jakarta.ws.rs.core.Response;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.OAuth2Constants;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.KeycloakBuilder;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Slf4j
@Component
@Profile("!dev-stub-idp & !test")
@RequiredArgsConstructor
public class KeycloakProvisioningAdapter implements IdentityProviderProvisioningPort {

    private final KeycloakAdminProperties properties;

    private Keycloak keycloak;

    @PostConstruct
    public void init() {
        this.keycloak = KeycloakBuilder.builder()
                .serverUrl(properties.getServerUrl())
                .realm(properties.getRealm())
                .clientId(properties.getClientId())
                .clientSecret(properties.getClientSecret())
                .grantType(OAuth2Constants.CLIENT_CREDENTIALS)
                .build();
    }

    @Override
    public IdentityProviderUserAccount createUser(CreateIdentityAccountCommand command) {
        Optional<UserRepresentation> existing = findRepresentationByEmail(command.email());
        if (existing.isPresent()) {
            UserRepresentation existingUser = existing.get();
            return toAccount(existingUser);
        }

        UserRepresentation userRepresentation = new UserRepresentation();
        userRepresentation.setEmail(command.email());
        userRepresentation.setUsername(command.username());
        userRepresentation.setFirstName(command.givenName());
        userRepresentation.setLastName(command.familyName());
        userRepresentation.setEnabled(command.active());
        userRepresentation.setEmailVerified(false);

        Response response = keycloak.realm(properties.getRealm())
                .users()
                .create(userRepresentation);

        try {
            int status = response.getStatus();
            if (status != Response.Status.CREATED.getStatusCode()) {
                throw new IllegalStateException("Failed to create Keycloak user, status=" + status);
            }
        } finally {
            response.close();
        }

        UserRepresentation createdUser = findRepresentationByEmail(command.email())
                .orElseThrow(() -> new IllegalStateException("Created Keycloak user but could not re-fetch it"));

        if (command.sendActivationInvite()) {
            sendActivationInvite(createdUser.getId());
        }

        return toAccount(createdUser);
    }

    @Override
    public void activateUser(String identityAccountId) {
        UserRepresentation user = getRepresentationById(identityAccountId);
        user.setEnabled(true);
        keycloak.realm(properties.getRealm()).users().get(identityAccountId).update(user);
    }

    @Override
    public void deactivateUser(String identityAccountId) {
        UserRepresentation user = getRepresentationById(identityAccountId);
        user.setEnabled(false);
        keycloak.realm(properties.getRealm()).users().get(identityAccountId).update(user);
    }

    @Override
    public void terminateSessions(String identityAccountId) {
        keycloak.realm(properties.getRealm()).users().get(identityAccountId).logout();
    }

    @Override
    public Optional<IdentityProviderUserAccount> findByEmail(String email) {
        return findRepresentationByEmail(email).map(this::toAccount);
    }

    @Override
    public void updateUser(String identityAccountId, UpdateIdentityAccountCommand command) {
        UserRepresentation user = getRepresentationById(identityAccountId);

        if (command.email() != null) {
            user.setEmail(command.email());
        }
        if (command.username() != null) {
            user.setUsername(command.username());
        }
        if (command.givenName() != null) {
            user.setFirstName(command.givenName());
        }
        if (command.familyName() != null) {
            user.setLastName(command.familyName());
        }
        if (command.active() != null) {
            user.setEnabled(command.active());
        }

        keycloak.realm(properties.getRealm()).users().get(identityAccountId).update(user);
    }

    private Optional<UserRepresentation> findRepresentationByEmail(String email) {
        return keycloak.realm(properties.getRealm())
                .users()
                .searchByEmail(email, true)
                .stream()
                .findFirst();
    }

    private UserRepresentation getRepresentationById(String identityAccountId) {
        return keycloak.realm(properties.getRealm())
                .users()
                .get(identityAccountId)
                .toRepresentation();
    }

    private IdentityProviderUserAccount toAccount(UserRepresentation representation) {
        return new IdentityProviderUserAccount(
                representation.getId(),
                representation.getEmail(),
                representation.getUsername(),
                Boolean.TRUE.equals(representation.isEnabled())
        );
    }

    private void sendActivationInvite(String userId) {
        keycloak.realm(properties.getRealm())
                .users()
                .get(userId)
                .sendVerifyEmail();
    }
}