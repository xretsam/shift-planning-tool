package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentFilterRequest;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ShiftAssignmentAccessPolicy {

    private final AuthorizationOverridePolicy authorizationOverridePolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public void ensureCanCreateAssignment(User actor, User assignedUser, Shift shift) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalAssignmentScope(actorProfile)) {
            return;
        }

        ensureSameDepartment(
                actor,
                shift.getDepartment().getId(),
                "You cannot assign shifts outside your department"
        );

        ensureSameDepartment(
                actor,
                assignedUser.getDepartment().getId(),
                "You cannot assign users outside your department"
        );
    }

    public void ensureCanViewAssignment(User actor, ShiftAssignment assignment) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalView(actorProfile)) {
            return;
        }

        if (assignment.getAssignedUser().getId().equals(actor.getId())) {
            return;
        }

        ensureSameDepartment(
                actor,
                assignment.getShift().getDepartment().getId(),
                "You cannot view assignments outside your department"
        );
    }

    public ShiftAssignmentFilterRequest applyViewScope(User actor, ShiftAssignmentFilterRequest filter) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile) || hasGlobalView(actorProfile)) {
            return filter;
        }

        ShiftAssignmentFilterRequest scoped = new ShiftAssignmentFilterRequest();
        scoped.setShiftId(filter.getShiftId());
        scoped.setAssignedUserId(filter.getAssignedUserId());
        scoped.setStatus(filter.getStatus());
        scoped.setDateFrom(filter.getDateFrom());
        scoped.setDateTo(filter.getDateTo());

        if (isAssignmentManagerLike(actorProfile)) {
            scoped.setDepartmentId(actor.getDepartment().getId());
        } else {
            scoped.setAssignedUserId(actor.getId());
        }

        return scoped;
    }

    public void ensureCanDeclineAssignment(User actor, ShiftAssignment assignment) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (!assignment.getAssignedUser().getId().equals(actor.getId())) {
            throw accessDenied("Only assigned user can decline this assignment");
        }
    }

    public void ensureCanCancelAssignment(User actor, ShiftAssignment assignment) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalAssignmentScope(actorProfile)) {
            return;
        }

        ensureSameDepartment(
                actor,
                assignment.getShift().getDepartment().getId(),
                "You cannot cancel assignments outside your department"
        );
    }

    private boolean hasGlobalView(EffectiveAuthorizationProfile actorProfile) {
        return actorProfile.getPermissions().contains(Permission.SHIFT_VIEW_ALL);
    }

    private boolean hasGlobalAssignmentScope(EffectiveAuthorizationProfile actorProfile) {
        return actorProfile.getPermissions().contains(Permission.SHIFT_ASSIGN_ALL);
    }

    private boolean isAssignmentManagerLike(EffectiveAuthorizationProfile actorProfile) {
        return actorProfile.getPermissions().contains(Permission.SHIFT_ASSIGN);
    }

    private void ensureSameDepartment(User actor, Long departmentId, String message) {
        if (actor.getDepartment() == null || departmentId == null) {
            throw accessDenied("Department information is missing");
        }

        if (!actor.getDepartment().getId().equals(departmentId)) {
            throw accessDenied(message);
        }
    }

    private ApplicationException accessDenied(String message) {
        return ApplicationException.of(ErrorCode.ACCESS_DENIED, message);
    }
}