package com.example.shiftplanningtool.notification;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.notification.dto.NotificationResponse;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationMapper notificationMapper;
    private final UserRepository userRepository;
    private final AuthorizationService authorizationService;
    private final NotificationAccessPolicy notificationAccessPolicy;

    // Event listeners call this after the assignment transaction has committed.
    @Transactional(Transactional.TxType.REQUIRES_NEW)
    public NotificationResponse createNotification(
            Long recipientUserId,
            NotificationType type,
            String title,
            String message,
            NotificationEntityType relatedEntityType,
            Long relatedEntityId
    ) {
        User recipient = userRepository.findById(recipientUserId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "User", "id", recipientUserId
                ));

        Notification notification = new Notification(
                recipient,
                type,
                title,
                message,
                relatedEntityType,
                relatedEntityId
        );

        Notification saved = notificationRepository.save(notification);
        return notificationMapper.toResponse(saved);
    }

    public NotificationResponse getById(Long notificationId) {
        User actor = authorizationService.getCurrentUser();

        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Notification", "id", notificationId
                ));

        notificationAccessPolicy.ensureCanAccessNotification(actor, notification);

        return notificationMapper.toResponse(notification);
    }

    public PageResponse<NotificationResponse> getNotificationsForUser(Long userId, Pageable pageable) {
        User actor = authorizationService.getCurrentUser();

        notificationAccessPolicy.ensureCanAccessUserNotifications(actor, userId);

        validatePageable(pageable);

        var page = notificationRepository
                .findByRecipientUserIdOrderByCreatedAtDesc(userId, pageable)
                .map(notificationMapper::toResponse);

        return PageResponse.from(page);
    }

    public NotificationResponse markAsRead(Long notificationId) {
        User actor = authorizationService.getCurrentUser();

        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Notification", "id", notificationId
                ));

        notificationAccessPolicy.ensureCanAccessNotification(actor, notification);

        notification.markAsRead();
        Notification updated = notificationRepository.save(notification);

        return notificationMapper.toResponse(updated);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Page size must not exceed 100"
            );
        }
    }
}
