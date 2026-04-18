package com.example.shiftplanningtool.security.auth;

import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthorizationService {

    private final CurrentUserProvider currentUserProvider;
    private final ExternalIdentityResolver externalIdentityResolver;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public User getCurrentUser() {
        return currentUserProvider.getCurrentUser();
    }

    public Long getCurrentUserId() {
        return currentUserProvider.getCurrentUserId();
    }

    public ExternalIdentity getCurrentExternalIdentity() {
        return externalIdentityResolver.resolveCurrentIdentity();
    }

    public EffectiveAuthorizationProfile getCurrentProfile() {
        return profileResolver.resolve(getCurrentUser());
    }

    public boolean hasPermission(Permission permission) {
        return getCurrentProfile().getPermissions().contains(permission);
    }
}