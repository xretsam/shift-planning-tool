package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.shift.dto.ShiftFilterRequest;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ShiftAccessPolicy {

    private final AuthorizationOverridePolicy authorizationOverridePolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public void ensureCanCreateShift(User actor, Department department) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalEdit(actorProfile)) {
            return;
        }

        ensureSameDepartment(
                actor,
                department,
                "You cannot create shifts for another department"
        );
    }

    public void ensureCanViewShift(User actor, Shift shift) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalView(actorProfile)) {
            return;
        }

        ensureSameDepartment(
                actor,
                shift.getDepartment(),
                "You cannot view shifts from another department"
        );
    }

    public void ensureCanEditShift(User actor, Shift shift) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile)) {
            return;
        }

        if (hasGlobalEdit(actorProfile)) {
            return;
        }

        ensureSameDepartment(
                actor,
                shift.getDepartment(),
                "You cannot modify shifts from another department"
        );
    }

    public ShiftFilterRequest applyViewScope(User actor, ShiftFilterRequest filter) {
        EffectiveAuthorizationProfile actorProfile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(actorProfile) || hasGlobalView(actorProfile)) {
            return filter;
        }

        ShiftFilterRequest scoped = new ShiftFilterRequest();
        scoped.setDepartmentId(actor.getDepartment().getId());
        scoped.setDateFrom(filter.getDateFrom());
        scoped.setDateTo(filter.getDateTo());
        scoped.setShiftTypeId(filter.getShiftTypeId());
        scoped.setStatus(filter.getStatus());

        return scoped;
    }

    private boolean hasGlobalView(EffectiveAuthorizationProfile actorProfile) {
        return actorProfile.getPermissions().contains(Permission.SHIFT_VIEW_ALL);
    }

    private boolean hasGlobalEdit(EffectiveAuthorizationProfile actorProfile) {
        return actorProfile.getPermissions().contains(Permission.SHIFT_EDIT_ALL);
    }

    private void ensureSameDepartment(User actor, Department targetDepartment, String message) {
        if (actor.getDepartment() == null || targetDepartment == null) {
            throw ApplicationException.of(
                    ErrorCode.ACCESS_DENIED,
                    "Department information is missing"
            );
        }

        if (!actor.getDepartment().getId().equals(targetDepartment.getId())) {
            throw ApplicationException.of(ErrorCode.ACCESS_DENIED, message);
        }
    }
}