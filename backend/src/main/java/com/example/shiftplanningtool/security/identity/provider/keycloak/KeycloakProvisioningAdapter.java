package com.example.shiftplanningtool.security.identity.provider.keycloak;

import com.example.shiftplanningtool.security.identity.provisioning.port.CreateIdentityAccountCommand;
import com.example.shiftplanningtool.security.identity.provisioning.port.IdentityAccountOnboarding;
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
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Slf4j
@Component
@Profile("keycloak-idp")
@RequiredArgsConstructor
public class KeycloakProvisioningAdapter implements IdentityProviderProvisioningPort {

    private static final String VERIFY_EMAIL_ACTION = "VERIFY_EMAIL";
    private static final String UPDATE_PASSWORD_ACTION = "UPDATE_PASSWORD";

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

            // This also makes a retry useful after the Keycloak user was
            // created but sending the action email failed.
            if (command.onboarding() instanceof IdentityAccountOnboarding.EmailInvitation) {
                sendActivationInvite(existingUser.getId());
            }

            return toAccount(existingUser);
        }

        UserRepresentation userRepresentation = new UserRepresentation();
        userRepresentation.setEmail(command.email());
        userRepresentation.setUsername(command.username());
        userRepresentation.setFirstName(command.givenName());
        userRepresentation.setLastName(command.familyName());
        userRepresentation.setEnabled(command.active());

        configureOnboarding(userRepresentation, command.onboarding());

        String createdUserId;
        Response response = keycloak.realm(properties.getRealm())
                .users()
                .create(userRepresentation);

        try {
            int status = response.getStatus();
            if (status != Response.Status.CREATED.getStatusCode()) {
                throw new IllegalStateException("Failed to create Keycloak user, status=" + status);
            }

            createdUserId = extractCreatedUserId(response)
                    .orElseThrow(() -> new IllegalStateException(
                            "Keycloak created the user but did not return its resource location"
                    ));
        } finally {
            response.close();
        }

        if (command.onboarding() instanceof IdentityAccountOnboarding.EmailInvitation) {
            sendActivationInvite(createdUserId);
        }

        UserRepresentation createdUser = getRepresentationById(createdUserId);
        log.info("Created Keycloak identity account for email={}", command.email());
        return toAccount(createdUser);
    }

    @Override
    public void activateUser(String identityAccountId) {
        UserRepresentation user = getRepresentationById(identityAccountId);
        user.setEnabled(true);
        userResource(identityAccountId).update(user);
    }

    @Override
    public void deactivateUser(String identityAccountId) {
        UserRepresentation user = getRepresentationById(identityAccountId);
        user.setEnabled(false);
        userResource(identityAccountId).update(user);
    }

    @Override
    public void terminateSessions(String identityAccountId) {
        userResource(identityAccountId).logout();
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

        userResource(identityAccountId).update(user);
    }

    private void configureOnboarding(
            UserRepresentation userRepresentation,
            IdentityAccountOnboarding onboarding
    ) {
        if (onboarding instanceof IdentityAccountOnboarding.EmailInvitation) {
            userRepresentation.setEmailVerified(false);
            userRepresentation.setRequiredActions(List.of(
                    VERIFY_EMAIL_ACTION,
                    UPDATE_PASSWORD_ACTION
            ));
            return;
        }

        if (onboarding instanceof IdentityAccountOnboarding.InitialPassword initialPassword) {
            CredentialRepresentation credential = new CredentialRepresentation();
            credential.setType(CredentialRepresentation.PASSWORD);
            credential.setValue(initialPassword.password());
            credential.setTemporary(initialPassword.temporary());

            userRepresentation.setEmailVerified(initialPassword.emailVerified());
            userRepresentation.setCredentials(List.of(credential));
            return;
        }

        if (onboarding instanceof IdentityAccountOnboarding.None) {
            userRepresentation.setEmailVerified(false);
            return;
        }

        throw new IllegalArgumentException("Unsupported identity onboarding: " + onboarding.getClass());
    }

    private Optional<UserRepresentation> findRepresentationByEmail(String email) {
        return keycloak.realm(properties.getRealm())
                .users()
                .searchByEmail(email, true)
                .stream()
                .findFirst();
    }

    private UserRepresentation getRepresentationById(String identityAccountId) {
        return userResource(identityAccountId).toRepresentation();
    }

    private UserResource userResource(String identityAccountId) {
        return keycloak.realm(properties.getRealm())
                .users()
                .get(identityAccountId);
    }

    private Optional<String> extractCreatedUserId(Response response) {
        if (response.getLocation() == null || response.getLocation().getPath() == null) {
            return Optional.empty();
        }

        String path = response.getLocation().getPath();
        int lastSlash = path.lastIndexOf('/');
        if (lastSlash < 0 || lastSlash == path.length() - 1) {
            return Optional.empty();
        }

        return Optional.of(path.substring(lastSlash + 1));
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
        userResource(userId).executeActionsEmail(List.of(
                VERIFY_EMAIL_ACTION,
                UPDATE_PASSWORD_ACTION
        ));
    }
}
