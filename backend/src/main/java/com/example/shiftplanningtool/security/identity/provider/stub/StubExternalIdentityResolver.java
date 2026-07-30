package com.example.shiftplanningtool.security.identity.provider.stub;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.identity.ExternalIdentity;
import com.example.shiftplanningtool.security.identity.ExternalIdentityResolver;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
@Profile("stub-idp")
public class StubExternalIdentityResolver implements ExternalIdentityResolver {

    @Override
    public ExternalIdentity resolveCurrentIdentity() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();

        if (!(authentication instanceof DevAuthenticationToken token)) {
            throw ApplicationException.of(
                    ErrorCode.UNAUTHENTICATED,
                    "No dev authentication token found"
            );
        }

        return new ExternalIdentity(
                token.getSubject(),
                token.getEmail(),
                token.getUsername()
        );
    }
}