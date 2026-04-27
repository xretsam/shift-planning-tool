package com.example.shiftplanningtool.shift.type;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.shift.type.dto.ShiftTypeFilterRequest;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ShiftTypeAccessPolicy {

    private final AuthorizationOverridePolicy authorizationOverridePolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public void ensureCanCreateShiftType(User actor, Department department) {
        var profile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.SHIFT_EDIT_ALL)) {
            return;
        }

        ensureSameDepartment(actor, department, "You cannot create shift types for another department");
    }

    public void ensureCanViewShiftType(User actor, ShiftType shiftType) {
        var profile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.SHIFT_VIEW_ALL)) {
            return;
        }

        ensureSameDepartment(actor, shiftType.getDepartment(), "You cannot view shift types from another department");
    }

    public void ensureCanEditShiftType(User actor, ShiftType shiftType) {
        var profile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.SHIFT_EDIT_ALL)) {
            return;
        }

        ensureSameDepartment(actor, shiftType.getDepartment(), "You cannot modify shift types from another department");
    }

    public ShiftTypeFilterRequest applyViewScope(User actor, ShiftTypeFilterRequest filter) {
        var profile = profileResolver.resolve(actor);

        if (authorizationOverridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.SHIFT_VIEW_ALL)) {
            return filter;
        }

        ShiftTypeFilterRequest scoped = new ShiftTypeFilterRequest();
        scoped.setDepartmentId(actor.getDepartment().getId());
        scoped.setName(filter.getName());
        scoped.setActive(filter.getActive());

        return scoped;
    }

    private void ensureSameDepartment(User actor, Department department, String message) {
        if (actor.getDepartment() == null || department == null) {
            throw ApplicationException.of(ErrorCode.ACCESS_DENIED, "Department information is missing");
        }

        if (!actor.getDepartment().getId().equals(department.getId())) {
            throw ApplicationException.of(ErrorCode.ACCESS_DENIED, message);
        }
    }
}