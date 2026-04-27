package com.example.shiftplanningtool.security.role;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Transactional
public class RoleAssignmentService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RoleManagementPolicy roleManagementPolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public void assignRoleToUser(User actor, Long targetUserId, Long roleId) {
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> ApplicationException.entityNotFound("User", "id", targetUserId));

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Role", "id", roleId));

        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (!roleManagementPolicy.canAssignRole(actorProfile, role)) {
            throw ApplicationException.of(ErrorCode.ROLE_ASSIGNMENT_DENIED,
                    "You are not allowed to assign role '%s'".formatted(role.getName()));
        }

        if (targetUser.getRoles().contains(role)) {
            throw ApplicationException.of(ErrorCode.ROLE_ASSIGNMENT_DENIED,
                    "User already has role '%s'".formatted(role.getName()));
        }

        targetUser.getRoles().add(role);
        userRepository.save(targetUser);
    }

    public void removeRoleFromUser(User actor, Long targetUserId, Long roleId) {
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> ApplicationException.entityNotFound("User", "id", targetUserId));

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Role", "id", roleId));

        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (!canRevokeRole(actorProfile, role)) {
            throw ApplicationException.of(ErrorCode.ROLE_ASSIGNMENT_DENIED,
                    "You are not allowed to remove role '%s'".formatted(role.getName()));
        }

        if (!targetUser.getRoles().contains(role)) {
            throw ApplicationException.of(ErrorCode.ROLE_ASSIGNMENT_DENIED,
                    "User does not have role '%s'".formatted(role.getName()));
        }

        targetUser.getRoles().remove(role);
        userRepository.save(targetUser);
    }

    private boolean canRevokeRole(EffectiveAuthorizationProfile actorProfile, Role role) {
        return roleManagementPolicy.canAssignRole(actorProfile, role);
    }
}