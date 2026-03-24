package com.example.shiftplanningtool.security.auth;

import com.example.shiftplanningtool.security.permission.Permission;
import lombok.Builder;
import lombok.Getter;

import java.util.Set;

@Getter
@Builder
public class EffectiveAuthorizationProfile {
    private final Set<Permission> permissions;
    private final int maxAssignableRoleLevel;
}
