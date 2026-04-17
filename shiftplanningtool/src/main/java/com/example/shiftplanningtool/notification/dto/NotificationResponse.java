package com.example.shiftplanningtool.notification.dto;

import com.example.shiftplanningtool.notification.NotificationEntityType;
import com.example.shiftplanningtool.notification.NotificationType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class NotificationResponse {

    private Long id;
    private Long recipientUserId;
    private NotificationType type;
    private String title;
    private String message;
    private NotificationEntityType relatedEntityType;
    private Long relatedEntityId;
    private boolean read;
    private LocalDateTime readAt;
    private LocalDateTime createdAt;
}