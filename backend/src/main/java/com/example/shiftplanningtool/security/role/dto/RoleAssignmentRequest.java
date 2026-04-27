package com.example.shiftplanningtool.security.role.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RoleAssignmentRequest {
    @NotNull
    private Long userId;

    @NotNull
    private Long roleId;
}