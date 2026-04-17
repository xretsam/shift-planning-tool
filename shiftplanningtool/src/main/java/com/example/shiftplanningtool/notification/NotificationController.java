package com.example.shiftplanningtool.notification;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.notification.dto.NotificationResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping("/{id}")
    public NotificationResponse getNotificationById(@PathVariable Long id) {
        return notificationService.getById(id);
    }

    @GetMapping
    public PageResponse<NotificationResponse> getNotifications(
            @RequestParam Long userId,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        return notificationService.getNotificationsForUser(userId, pageable);
    }

    @PostMapping("/{id}/read")
    public NotificationResponse markAsRead(@PathVariable Long id) {
        return notificationService.markAsRead(id);
    }
}