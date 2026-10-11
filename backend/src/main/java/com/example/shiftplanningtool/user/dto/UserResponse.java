package com.example.shiftplanningtool.user.dto;

import com.example.shiftplanningtool.security.permission.Permission;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.Set;

@Getter
@Builder
public class UserResponse {

    private Long id;

    private String fullName;
    private String givenName;
    private String familyName;

    private Long departmentId;
    private String departmentName;

    private Set<String> roles;

    @Schema(description = "Union of permissions granted by the user's application roles, independent of the identity provider",
            requiredMode = Schema.RequiredMode.REQUIRED)
    private Set<Permission> permissions;

    @Schema(description = "Highest role management level this user may assign; role operations also require their corresponding permission",
            requiredMode = Schema.RequiredMode.REQUIRED)
    private int maxAssignableRoleLevel;

    private String email;
    private Integer personnelId;
    private String jobTitle;

    private Boolean active;
    private String preferredLanguage;

    private LocalDateTime createdAt;
}
