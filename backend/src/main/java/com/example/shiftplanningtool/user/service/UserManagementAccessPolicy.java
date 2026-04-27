package com.example.shiftplanningtool.user.service;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.dto.UpdateUserRequest;
import com.example.shiftplanningtool.user.dto.UserFilterRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class UserManagementAccessPolicy {

    private final AuthorizationOverridePolicy authorizationOverridePolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public void ensureCanViewUser(User actor, User target) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalUserView(actorProfile)) {
            return;
        }

        if (isSelf(actor, target)) {
            return;
        }

        ensureSameDepartment(actor, target, "You cannot view users from another department");
    }

    public void ensureCanCreateUser(User actor, Department targetDepartment) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalUserView(actorProfile)) {
            return;
        }

        ensureSameDepartment(actor, targetDepartment, "You cannot create users in another department");
    }

    public void ensureCanUpdateUser(User actor, User target, UpdateUserRequest request) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (isSelf(actor, target)) {
            ensureSelfUpdateAllowed(request);
            return;
        }

        if (hasGlobalUserView(actorProfile)) {
            return;
        }

        ensureSameDepartment(actor, target, "You cannot update users from another department");

        if (request.getDepartmentId() != null
                && !actor.getDepartment().getId().equals(request.getDepartmentId())) {
            throw accessDenied("You cannot move a user to another department");
        }
    }

    public void ensureCanActivateUser(User actor, User target) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (isSelf(actor, target)) {
            throw accessDenied("You cannot activate yourself through administrative user management");
        }

        if (hasGlobalUserView(actorProfile)) {
            return;
        }

        ensureSameDepartment(actor, target, "You cannot activate users from another department");
    }

    public void ensureCanDeactivateUser(User actor, User target) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (isSelf(actor, target)) {
            throw accessDenied("You cannot deactivate yourself");
        }

        if (hasGlobalUserView(actorProfile)) {
            return;
        }

        ensureSameDepartment(actor, target, "You cannot deactivate users from another department");
    }

    private boolean hasGlobalUserView(EffectiveAuthorizationProfile actorProfile) {
        return actorProfile.getPermissions().contains(Permission.USER_VIEW_ALL);
    }

    private void ensureSelfUpdateAllowed(UpdateUserRequest request) {
        if (request.getDepartmentId() != null) {
            throw accessDenied("You cannot change your own department");
        }
        if (request.getPersonnelId() != null) {
            throw accessDenied("You cannot change your own personnel ID");
        }
        if (request.getEmail() != null) {
            throw accessDenied("You cannot change your own email");
        }
        if (request.getJobTitle() != null) {
            throw accessDenied("You cannot change your own job title");
        }
    }

    private boolean isSelf(User actor, User target) {
        return actor.getId().equals(target.getId());
    }

    private void ensureSameDepartment(User actor, User target, String message) {
        if (actor.getDepartment() == null || target.getDepartment() == null) {
            throw accessDenied("Department information is missing");
        }

        if (!actor.getDepartment().getId().equals(target.getDepartment().getId())) {
            throw accessDenied(message);
        }
    }

    private void ensureSameDepartment(User actor, Department targetDepartment, String message) {
        if (actor.getDepartment() == null || targetDepartment == null) {
            throw accessDenied("Department information is missing");
        }

        if (!actor.getDepartment().getId().equals(targetDepartment.getId())) {
            throw accessDenied(message);
        }
    }

    public UserFilterRequest applyViewScope(User actor, UserFilterRequest filter) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return filter;
        }

        if (hasGlobalUserView(actorProfile)) {
            return filter;
        }

        UserFilterRequest scopedFilter = new UserFilterRequest();
        scopedFilter.setFullName(filter.getFullName());
        scopedFilter.setEmail(filter.getEmail());
        scopedFilter.setPersonnelId(filter.getPersonnelId());
        scopedFilter.setActive(filter.getActive());
        scopedFilter.setPreferredLanguage(filter.getPreferredLanguage());
        scopedFilter.setRoleName(filter.getRoleName());
        scopedFilter.setDepartmentId(actor.getDepartment().getId());

        return scopedFilter;
    }

    private ApplicationException accessDenied(String message) {
        return ApplicationException.of(ErrorCode.ACCESS_DENIED, message);
    }
}