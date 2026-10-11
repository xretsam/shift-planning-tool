package com.example.shiftplanningtool.user;

import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.support.factory.RoleTestFactory;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

class UserMapperTest {

    @Test
    void combinesPermissionsAndUsesHighestAssignmentLimitAcrossCustomRoles() {
        var reader = RoleTestFactory.role("CUSTOM_READER", 50, 10, Set.of(Permission.USER_VIEW));
        var scheduler = RoleTestFactory.role("CUSTOM_SCHEDULER", 30, 20,
                Set.of(Permission.USER_VIEW, Permission.SHIFT_ASSIGN, Permission.ROLE_ASSIGN));
        var user = User.builder().roles(Set.of(reader, scheduler)).build();
        var response = new UserMapper(new EffectiveAuthorizationProfileResolver()).toResponse(user);
        assertEquals(Set.of("CUSTOM_READER", "CUSTOM_SCHEDULER"), response.getRoles());
        assertEquals(Set.of(Permission.USER_VIEW, Permission.SHIFT_ASSIGN, Permission.ROLE_ASSIGN), response.getPermissions());
        assertEquals(20, response.getMaxAssignableRoleLevel());
    }
}
