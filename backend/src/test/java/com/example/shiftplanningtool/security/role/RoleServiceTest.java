package com.example.shiftplanningtool.security.role;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.security.role.dto.CreateRoleRequest;
import com.example.shiftplanningtool.security.role.dto.UpdateRoleRequest;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import java.util.Optional;
import java.util.Set;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RoleServiceTest {
    @Mock RoleRepository roles;
    @Mock UserRepository users;
    @Mock EffectiveAuthorizationProfileResolver resolver;
    private RoleService service;
    private final User actor = new User();
    private Role role;

    @BeforeEach void setUp() {
        service = new RoleService(roles, new RoleManagementPolicy(), resolver, users);
        when(resolver.resolve(actor)).thenReturn(EffectiveAuthorizationProfile.builder().maxAssignableRoleLevel(20)
                .permissions(Set.of(Permission.ROLE_CREATE, Permission.ROLE_EDIT, Permission.ROLE_DELETE, Permission.USER_VIEW)).build());
        role = new Role(); role.setId(10L); role.setName("Reader"); role.setManagementLevel(10);
        role.setMaxAssignableRoleLevel(0); role.setPermissions(Set.of(Permission.USER_VIEW));
    }

    private CreateRoleRequest create() {
        var request = new CreateRoleRequest(); request.setName("  Reader  "); request.setDescription("Read users");
        request.setManagementLevel(10); request.setMaxAssignableRoleLevel(0); request.setPermissions(Set.of(Permission.USER_VIEW));
        return request;
    }
    private UpdateRoleRequest update() {
        var request = new UpdateRoleRequest(); request.setName("Reader"); request.setManagementLevel(10);
        request.setMaxAssignableRoleLevel(0); request.setPermissions(Set.of(Permission.USER_VIEW)); return request;
    }

    @Test void duplicateCreateNormalizesNameAndReturnsConflict() {
        when(roles.existsByNameIgnoreCase("Reader")).thenReturn(true);
        assertEquals(ErrorCode.DUPLICATE_ENTITY, assertThrows(ApplicationException.class, () -> service.createRole(actor, create())).getErrorCode());
        verify(roles, never()).save(any());
    }
    @Test void duplicateRenameReturnsConflict() {
        when(roles.findById(10L)).thenReturn(Optional.of(role)); when(roles.existsByNameIgnoreCase("Other")).thenReturn(true);
        var request = update(); request.setName("  Other ");
        assertEquals(ErrorCode.DUPLICATE_ENTITY, assertThrows(ApplicationException.class, () -> service.updateRole(actor, 10L, request)).getErrorCode());
        verify(roles, never()).save(any());
    }
    @Test void invalidAssignmentThresholdIsValidationError() {
        var request = create(); request.setMaxAssignableRoleLevel(11);
        assertEquals(ErrorCode.VALIDATION_ERROR, assertThrows(ApplicationException.class, () -> service.createRole(actor, request)).getErrorCode());
        verify(roles, never()).save(any());
    }
    @Test void cannotGrantPermissionsOrLevelsBeyondOwnAuthority() {
        var request = create(); request.setPermissions(Set.of(Permission.SYSTEM_ADMIN));
        assertThrows(AccessDeniedException.class, () -> service.createRole(actor, request));
        request.setPermissions(Set.of(Permission.USER_VIEW)); request.setManagementLevel(21);
        assertThrows(AccessDeniedException.class, () -> service.createRole(actor, request));
        verify(roles, never()).save(any());
    }
    @Test void assignedRoleCannotBeDeleted() {
        when(roles.findById(10L)).thenReturn(Optional.of(role)); when(users.existsByRolesId(10L)).thenReturn(true);
        var error = assertThrows(ApplicationException.class, () -> service.deleteRole(actor, 10L));
        assertEquals(ErrorCode.VALIDATION_ERROR, error.getErrorCode()); assertTrue(error.getMessage().contains("Remove those assignments"));
        verify(roles, never()).delete(any());
    }
    @Test void unassignedRoleCanBeDeleted() {
        when(roles.findById(10L)).thenReturn(Optional.of(role)); service.deleteRole(actor, 10L); verify(roles).delete(role);
    }
    @Test void builtInRolesCannotBeUpdatedOrDeleted() {
        role.setSystemManaged(true); when(roles.findById(10L)).thenReturn(Optional.of(role));
        assertThrows(AccessDeniedException.class, () -> service.updateRole(actor, 10L, update()));
        assertThrows(AccessDeniedException.class, () -> service.deleteRole(actor, 10L));
        verifyNoInteractions(users); verify(roles, never()).save(any()); verify(roles, never()).delete(any());
    }
    @Test void cannotEditOrDeleteRoleWithPermissionsTheActorDoesNotHold() {
        role.setPermissions(Set.of(Permission.SYSTEM_ADMIN)); when(roles.findById(10L)).thenReturn(Optional.of(role));
        assertThrows(AccessDeniedException.class, () -> service.updateRole(actor, 10L, update()));
        assertThrows(AccessDeniedException.class, () -> service.deleteRole(actor, 10L));
        verifyNoInteractions(users); verify(roles, never()).save(any()); verify(roles, never()).delete(any());
    }
}
