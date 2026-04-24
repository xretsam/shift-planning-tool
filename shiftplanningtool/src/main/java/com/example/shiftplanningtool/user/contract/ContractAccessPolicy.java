package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfile;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.contract.dto.ContractFilterRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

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

    public ContractFilterRequest applyViewScope(User actor, ContractFilterRequest filter) {
        EffectiveAuthorizationProfile profile = profileResolver.resolve(actor);

        if (overridePolicy.bypassAllChecks(profile)
                || profile.getPermissions().contains(Permission.USER_VIEW_ALL)) {
            return filter;
        }

        ContractFilterRequest scoped = new ContractFilterRequest();
        scoped.setUserId(filter.getUserId());
        scoped.setStatus(filter.getStatus());
        scoped.setContractType(filter.getContractType());

        return scoped;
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