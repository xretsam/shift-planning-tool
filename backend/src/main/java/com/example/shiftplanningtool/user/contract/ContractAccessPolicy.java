package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.data.jpa.domain.Specification;

@Component
@RequiredArgsConstructor
public class ContractAccessPolicy {

    private final AuthorizationOverridePolicy overridePolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public void ensureCanViewContract(User actor, Contract contract) {
        EffectiveAuthorizationProfile profile = profileResolver.resolve(actor);

        if (overridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.USER_VIEW_ALL)) {
            return;
        }

        if (contract.getUser().getId().equals(actor.getId())) {
            return;
        }

        ensureSameDepartment(actor, contract.getUser(), "You cannot view contracts outside your department");
    }

    public void ensureCanViewUserContract(User actor, User targetUser) {
        EffectiveAuthorizationProfile profile = profileResolver.resolve(actor);

        if (overridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.USER_VIEW_ALL)) {
            return;
        }

        if (actor.getId().equals(targetUser.getId())) {
            return;
        }

        ensureSameDepartment(actor, targetUser, "You cannot view contracts outside your department");
    }

    public void ensureCanManageContract(User actor, User targetUser) {
        EffectiveAuthorizationProfile profile = profileResolver.resolve(actor);

        if (overridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.USER_EDIT_ALL)) {
            return;
        }

        ensureSameDepartment(actor, targetUser, "You cannot manage contracts outside your department");
    }

    public Specification<Contract> viewScope(User actor) {
        EffectiveAuthorizationProfile profile = profileResolver.resolve(actor);

        if (overridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.USER_VIEW_ALL)) {
            return (root, query, cb) -> cb.conjunction();
        }

        // Apply scope in SQL, before pagination and counting. Request filters can
        // narrow this predicate but can never replace it.
        if (actor.getDepartment() == null) {
            if (actor.getId() == null) {
                throw ApplicationException.of(ErrorCode.ACCESS_DENIED, "Account information is missing");
            }
            return ContractSpecifications.hasUserId(actor.getId());
        }
        return ContractSpecifications.hasDepartmentId(actor.getDepartment().getId());
    }

    private void ensureSameDepartment(User actor, User target, String message) {
        if (actor.getDepartment() == null || target.getDepartment() == null) {
            throw ApplicationException.of(ErrorCode.ACCESS_DENIED, "Department information is missing");
        }

        if (!actor.getDepartment().getId().equals(target.getDepartment().getId())) {
            throw ApplicationException.of(ErrorCode.ACCESS_DENIED, message);
        }
    }
}
