package com.example.shiftplanningtool.security.role;

import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.permission.Permission;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class RoleManagementPolicy {

    public boolean canAssignRole(EffectiveAuthorizationProfile actor, Role targetRole) {
        return actor.getPermissions().contains(Permission.ROLE_ASSIGN)
                && targetRole.getManagementLevel() <= actor.getMaxAssignableRoleLevel();
//                && actor.getPermissions().containsAll(targetRole.getPermissions());
    }

    public boolean canCreateRole(EffectiveAuthorizationProfile actor, int managementLevel, Set<Permission> permissions) {
        return actor.getPermissions().contains(Permission.ROLE_CREATE)
                && managementLevel <= actor.getMaxAssignableRoleLevel()
                && actor.getPermissions().containsAll(permissions);
    }

    public boolean canEditRole(EffectiveAuthorizationProfile actor, Role existingRole, Set<Permission> newPermissions) {
        return actor.getPermissions().contains(Permission.ROLE_EDIT)
                && existingRole.getManagementLevel() <= actor.getMaxAssignableRoleLevel()
                && actor.getPermissions().containsAll(existingRole.getPermissions())
                && actor.getPermissions().containsAll(newPermissions);
    }

    public boolean canDeleteRole(EffectiveAuthorizationProfile actor, Role role) {
        return actor.getPermissions().contains(Permission.ROLE_DELETE)
                && role.getManagementLevel() <= actor.getMaxAssignableRoleLevel()
                && actor.getPermissions().containsAll(role.getPermissions());
    }
}