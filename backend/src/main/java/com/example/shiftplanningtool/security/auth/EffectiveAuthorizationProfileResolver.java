package com.example.shiftplanningtool.security.auth;

import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.security.role.Role;
import com.example.shiftplanningtool.user.User;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

@Component
public class EffectiveAuthorizationProfileResolver {

    public EffectiveAuthorizationProfile resolve(User user) {
        Set<Role> roles = user.getRoles();

        Set<Permission> permissions = roles.stream()
                .flatMap(role -> role.getPermissions().stream())
                .collect(Collectors.toSet());

        int maxAssignableRoleLevel = roles.stream()
                .map(Role::getMaxAssignableRoleLevel)
                .max(Integer::compareTo)
                .orElse(0);

        return EffectiveAuthorizationProfile.builder()
                .permissions(permissions)
                .maxAssignableRoleLevel(maxAssignableRoleLevel)
                .build();
    }
}