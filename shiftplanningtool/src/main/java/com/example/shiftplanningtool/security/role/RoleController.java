package com.example.shiftplanningtool.security.role;

import com.example.shiftplanningtool.security.role.dto.CreateRoleRequest;
import com.example.shiftplanningtool.security.role.dto.RoleResponse;
import com.example.shiftplanningtool.security.role.dto.UpdateRoleRequest;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roles")
@RequiredArgsConstructor
public class RoleController {

    private final RoleService roleService;
    private final AuthorizationService authorizationService;

    @GetMapping
    public List<RoleResponse> getAllRoles() {
        return roleService.getAllRoles();
    }

    @GetMapping("/{roleId}")
    public RoleResponse getRoleById(@PathVariable Long roleId) {
        return roleService.getRoleById(roleId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RoleResponse createRole(@Valid @RequestBody CreateRoleRequest request) {
        User actor = authorizationService.getCurrentUser();
        return roleService.createRole(actor, request);
    }

    @PutMapping("/{roleId}")
    public RoleResponse updateRole(
            @PathVariable Long roleId,
            @Valid @RequestBody UpdateRoleRequest request
    ) {
        User actor = authorizationService.getCurrentUser();
        return roleService.updateRole(actor, roleId, request);
    }

    @DeleteMapping("/{roleId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRole(@PathVariable Long roleId) {
        User actor = authorizationService.getCurrentUser();
        roleService.deleteRole(actor, roleId);
    }
}