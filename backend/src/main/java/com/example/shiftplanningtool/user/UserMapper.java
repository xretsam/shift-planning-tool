package com.example.shiftplanningtool.user;

import com.example.shiftplanningtool.user.dto.UserResponse;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class UserMapper {

    private final EffectiveAuthorizationProfileResolver profileResolver;

    public UserResponse toResponse(User user) {
        var profile = profileResolver.resolve(user);
        return UserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .givenName(user.getGivenName())
                .familyName(user.getFamilyName())
                .departmentId(user.getDepartment() != null ? user.getDepartment().getId() : null)
                .departmentName(user.getDepartment() != null ? user.getDepartment().getName() : null)
                .roles(user.getRoles().stream()
                        .map(role -> role.getName())
                        .collect(Collectors.toSet()))
                .permissions(profile.getPermissions())
                .maxAssignableRoleLevel(profile.getMaxAssignableRoleLevel())
                .email(user.getEmail())
                .personnelId(user.getPersonnelId())
                .jobTitle(user.getJobTitle())
                .active(user.getActive())
                .preferredLanguage(user.getPreferredLanguage())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
