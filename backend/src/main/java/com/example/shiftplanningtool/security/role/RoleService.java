package com.example.shiftplanningtool.security.role;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.role.dto.CreateRoleRequest;
import com.example.shiftplanningtool.security.role.dto.RoleResponse;
import com.example.shiftplanningtool.security.role.dto.UpdateRoleRequest;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class RoleService {

    private final RoleRepository roleRepository;
    private final RoleManagementPolicy roleManagementPolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;
    private final UserRepository userRepository;

    public RoleResponse createRole(User actor, CreateRoleRequest request) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (!roleManagementPolicy.canCreateRole(
                actorProfile,
                request.getManagementLevel(),
                request.getPermissions()
        )) {
            throw new AccessDeniedException("You are not allowed to create this role");
        }

        validateRoleLevels(request.getManagementLevel(), request.getMaxAssignableRoleLevel());

        if (roleRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw ApplicationException.duplicateEntity("Role", "name", request.getName().trim());
        }

        Role role = new Role();
        role.setName(request.getName().trim());
        role.setDescription(request.getDescription());
        role.setManagementLevel(request.getManagementLevel());
        role.setMaxAssignableRoleLevel(request.getMaxAssignableRoleLevel());
        role.setPermissions(request.getPermissions());

        Role savedRole = roleRepository.save(role);
        return toResponse(savedRole);
    }

    public RoleResponse updateRole(User actor, Long roleId, UpdateRoleRequest request) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        Role existingRole = roleRepository.findById(roleId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Role", "id", roleId));

        if (Boolean.TRUE.equals(existingRole.getSystemManaged())) {
            throw new AccessDeniedException("System managed role cannot be edited");
        }

        if (!roleManagementPolicy.canEditRole(
                actorProfile,
                existingRole,
                request.getPermissions()
        )) {
            throw new AccessDeniedException("You are not allowed to edit this role");
        }

        validateRoleLevels(request.getManagementLevel(), request.getMaxAssignableRoleLevel());

        if (request.getManagementLevel() > actorProfile.getMaxAssignableRoleLevel()) {
            throw new AccessDeniedException("You cannot raise role management level above your assignable threshold");
        }

        if (request.getMaxAssignableRoleLevel() > actorProfile.getMaxAssignableRoleLevel()) {
            throw new AccessDeniedException("You cannot grant role assignment power above your own");
        }

        if (!existingRole.getName().equalsIgnoreCase(request.getName().trim())
                && roleRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw ApplicationException.duplicateEntity("Role", "name", request.getName().trim());
        }

        existingRole.setName(request.getName().trim());
        existingRole.setDescription(request.getDescription());
        existingRole.setManagementLevel(request.getManagementLevel());
        existingRole.setMaxAssignableRoleLevel(request.getMaxAssignableRoleLevel());
        existingRole.setPermissions(request.getPermissions());

        Role updatedRole = roleRepository.save(existingRole);
        return toResponse(updatedRole);
    }

    public void deleteRole(User actor, Long roleId) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Role", "id", roleId));

        if (Boolean.TRUE.equals(role.getSystemManaged())) {
            throw new AccessDeniedException("System managed role cannot be deleted");
        }

        if (!roleManagementPolicy.canDeleteRole(actorProfile, role)) {
            throw new AccessDeniedException("You are not allowed to delete this role");
        }

        if (userRepository.existsByRolesId(roleId)) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR,
                    "Role is assigned to users. Remove those assignments before deleting it.");
        }

        roleRepository.delete(role);
    }

    @Transactional
    public RoleResponse getRoleById(Long roleId) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Role", "id", roleId));
        return toResponse(role);
    }

    @Transactional
    public List<RoleResponse> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    private void validateRoleLevels(Integer managementLevel, Integer maxAssignableRoleLevel) {
        if (managementLevel == null || maxAssignableRoleLevel == null) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "Role levels must not be null");
        }

        if (managementLevel < 0 || maxAssignableRoleLevel < 0) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "Role levels must be non-negative");
        }

        if (maxAssignableRoleLevel > managementLevel) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR,
                    "maxAssignableRoleLevel should not be higher than managementLevel"
            );
        }
    }

    private RoleResponse toResponse(Role role) {
        return RoleResponse.builder()
                .id(role.getId())
                .name(role.getName())
                .description(role.getDescription())
                .managementLevel(role.getManagementLevel())
                .maxAssignableRoleLevel(role.getMaxAssignableRoleLevel())
                .systemManaged(role.getSystemManaged())
                .permissions(role.getPermissions())
                .build();
    }
}
