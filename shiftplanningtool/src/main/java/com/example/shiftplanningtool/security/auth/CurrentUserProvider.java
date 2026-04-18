package com.example.shiftplanningtool.security.auth;

import com.example.shiftplanningtool.security.identity.UserIdentityLinkingService;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CurrentUserProvider {

    private final ExternalIdentityResolver externalIdentityResolver;
    private final UserIdentityLinkingService userIdentityLinkingService;

    public User getCurrentUser() {
        ExternalIdentity identity = externalIdentityResolver.resolveCurrentIdentity();
        return userIdentityLinkingService.resolveOrBindUser(identity);
    }

    public Long getCurrentUserId() {
        return getCurrentUser().getId();
    }
}