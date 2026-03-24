package com.example.shiftplanningtool.security.role;

import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class RoleAssignmentController {

    private final RoleAssignmentService roleAssignmentService;
    private final AuthorizationService authorizationService;

    @PostMapping("/{userId}/roles/{roleId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void assignRoleToUser(
            @PathVariable Long userId,
            @PathVariable Long roleId
    ) {
        User actor = authorizationService.getCurrentUser();
        roleAssignmentService.assignRoleToUser(actor, userId, roleId);
    }

    @DeleteMapping("/{userId}/roles/{roleId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeRoleFromUser(
            @PathVariable Long userId,
            @PathVariable Long roleId
    ) {
        User actor = authorizationService.getCurrentUser();
        roleAssignmentService.removeRoleFromUser(actor, userId, roleId);
    }
}