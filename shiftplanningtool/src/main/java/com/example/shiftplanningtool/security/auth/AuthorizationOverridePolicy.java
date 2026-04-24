package com.example.shiftplanningtool.security.auth;

import com.example.shiftplanningtool.security.permission.Permission;
import org.springframework.stereotype.Component;

@Component
public class AuthorizationOverridePolicy {

    public boolean bypassAllChecks(EffectiveAuthorizationProfile actorProfile) {
        return actorProfile.getPermissions().contains(Permission.SYSTEM_ADMIN);
    }
}