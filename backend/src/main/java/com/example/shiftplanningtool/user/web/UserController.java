package com.example.shiftplanningtool.user.web;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.user.dto.CreateUserRequest;
import com.example.shiftplanningtool.user.dto.UpdateUserRequest;
import com.example.shiftplanningtool.user.dto.UserFilterRequest;
import com.example.shiftplanningtool.user.dto.UserResponse;
import com.example.shiftplanningtool.user.service.UserManagementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserManagementService userManagementService;
    private final AuthorizationService authorizationService;

    @GetMapping
    public PageResponse<UserResponse> getUsers(
            @RequestParam(required = false) String fullName,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) Integer personnelId,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String preferredLanguage,
            @RequestParam(required = false) String roleName,
            @PageableDefault(size = 20, sort = "fullName") Pageable pageable
    ) {
        authorizationService.requirePermission(Permission.USER_VIEW);

        UserFilterRequest filter = new UserFilterRequest();
        filter.setFullName(fullName);
        filter.setDepartmentId(departmentId);
        filter.setEmail(email);
        filter.setPersonnelId(personnelId);
        filter.setActive(active);
        filter.setPreferredLanguage(preferredLanguage);
        filter.setRoleName(roleName);

        return userManagementService.getUsers(filter, pageable);
    }

    @GetMapping("/{id}")
    public UserResponse getUserById(@PathVariable Long id) {
        authorizationService.requirePermission(Permission.USER_VIEW);
        return userManagementService.getUserById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createUser(@Valid @RequestBody CreateUserRequest request) {
        authorizationService.requirePermission(Permission.USER_CREATE);
        return userManagementService.createUser(request);
    }

    @PutMapping("/{id}")
    public UserResponse replaceUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request
    ) {
        authorizationService.requirePermission(Permission.USER_EDIT);
        validatePutRequest(request);
        return userManagementService.updateUser(id, request);
    }

    @PatchMapping("/{id}")
    public UserResponse patchUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request
    ) {
        authorizationService.requirePermission(Permission.USER_EDIT);
        return userManagementService.updateUser(id, request);
    }

    @PatchMapping("/{id}/activate")
    public UserResponse activateUser(@PathVariable Long id) {
        authorizationService.requirePermission(Permission.USER_ACTIVATE);
        return userManagementService.activateUser(id);
    }

    @PatchMapping("/{id}/deactivate")
    public UserResponse deactivateUser(@PathVariable Long id) {
        authorizationService.requirePermission(Permission.USER_DEACTIVATE);
        return userManagementService.deactivateUser(id);
    }

    private void validatePutRequest(UpdateUserRequest request) {
        if (request.getFullName() == null || request.getFullName().isBlank()) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "fullName is required for PUT");
        }
        if (request.getDepartmentId() == null) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "departmentId is required for PUT");
        }
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "email is required for PUT");
        }
        if (request.getPersonnelId() == null) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "personnelId is required for PUT");
        }
        if (request.getJobTitle() == null || request.getJobTitle().isBlank()) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "jobTitle is required for PUT");
        }
    }
}