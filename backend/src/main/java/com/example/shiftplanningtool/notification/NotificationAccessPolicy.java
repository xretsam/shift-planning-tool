package com.example.shiftplanningtool.notification;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class NotificationAccessPolicy {

    private final AuthorizationOverridePolicy overridePolicy;
    private final EffectiveAuthorizationProfileResolver profileResolver;

    public void ensureCanAccessNotification(User actor, Notification notification) {
        var profile = profileResolver.resolve(actor);

        if (overridePolicy.bypassAllChecks(profile)) {
            return;
        }

        if (!notification.getRecipientUser().getId().equals(actor.getId())) {
            throw ApplicationException.of(
                    ErrorCode.ACCESS_DENIED,
                    "You can access only your own notifications"
            );
        }
    }

    public void ensureCanAccessUserNotifications(User actor, Long targetUserId) {
        var profile = profileResolver.resolve(actor);

        if (overridePolicy.bypassAllChecks(profile)) {
            return;
        }

        if (!actor.getId().equals(targetUserId)) {
            throw ApplicationException.of(
                    ErrorCode.ACCESS_DENIED,
                    "You can access only your own notifications"
            );
        }
    }
}
