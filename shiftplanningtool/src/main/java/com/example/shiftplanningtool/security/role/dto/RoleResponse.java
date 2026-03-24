package com.example.shiftplanningtool.security.role.dto;

import com.example.shiftplanningtool.security.permission.Permission;
import lombok.Builder;
import lombok.Getter;

import java.util.Set;

@Getter
@Builder
public class RoleResponse {
    private Long id;
    private String name;
    private String description;
    private Integer managementLevel;
    private Integer maxAssignableRoleLevel;
    private Boolean systemManaged;
    private Set<Permission> permissions;
}