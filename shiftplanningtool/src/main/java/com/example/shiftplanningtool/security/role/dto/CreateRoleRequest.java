package com.example.shiftplanningtool.security.role.dto;

import com.example.shiftplanningtool.security.permission.Permission;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.HashSet;
import java.util.Set;

@Getter
@Setter
public class CreateRoleRequest {

    @NotBlank
    @Size(max = 100)
    private String name;

    @Size(max = 255)
    private String description;

    @NotNull
    @PositiveOrZero
    private Integer managementLevel;

    @NotNull
    @PositiveOrZero
    private Integer maxAssignableRoleLevel;

    @NotNull
    @Size(min = 1)
    private Set<Permission> permissions = new HashSet<>();
}