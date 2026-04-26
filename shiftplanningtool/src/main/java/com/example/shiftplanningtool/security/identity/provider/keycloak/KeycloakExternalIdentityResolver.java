package com.example.shiftplanningtool.security.identity.provider.keycloak;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.identity.ExternalIdentity;
import com.example.shiftplanningtool.security.identity.ExternalIdentityResolver;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Profile("!dev-stub-idp & !test")
@Component
public class KeycloakExternalIdentityResolver implements ExternalIdentityResolver {

    @Override
    public ExternalIdentity resolveCurrentIdentity() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            throw ApplicationException.of(ErrorCode.UNAUTHENTICATED,
                    "No authenticated JWT principal found in security context");
        }

        return new ExternalIdentity(
                jwt.getSubject(),
                jwt.getClaimAsString("email"),
                jwt.getClaimAsString("preferred_username")
        );
    }
}