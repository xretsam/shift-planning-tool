package com.example.shiftplanningtool.notification.listener;

import com.example.shiftplanningtool.notification.NotificationEntityType;
import com.example.shiftplanningtool.notification.NotificationService;
import com.example.shiftplanningtool.notification.NotificationType;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignment;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCancelledEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCreatedEvent;
import com.example.shiftplanningtool.shift.event.ShiftCancelledEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.HashSet;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class NotificationEventListener {

    private final NotificationService notificationService;
    private final ShiftAssignmentRepository shiftAssignmentRepository;

    @TransactionalEventListener
    public void onShiftAssignmentCreated(ShiftAssignmentCreatedEvent event) {
        notificationService.createNotification(
                event.assignedUserId(),
                NotificationType.SHIFT_ASSIGNED,
                "New shift assignment",
                "You have been assigned to a shift.",
                NotificationEntityType.SHIFT_ASSIGNMENT,
                event.assignmentId()
        );
    }

    @TransactionalEventListener
    public void onShiftAssignmentCancelled(ShiftAssignmentCancelledEvent event) {
        notificationService.createNotification(
                event.assignedUserId(),
                NotificationType.SHIFT_ASSIGNMENT_CANCELLED,
                "Shift assignment cancelled",
                "Your shift assignment has been cancelled.",
                NotificationEntityType.SHIFT_ASSIGNMENT,
                event.assignmentId()
        );
    }

    @TransactionalEventListener
    public void onShiftCancelled(ShiftCancelledEvent event) {
        var assignments = shiftAssignmentRepository.findByShiftIdAndStatus(
                event.shiftId(),
                ShiftAssignmentStatus.CANCELLED
        );

        Set<Long> notifiedUserIds = new HashSet<>();

        for (ShiftAssignment assignment : assignments) {
            Long recipientUserId = assignment.getAssignedUser().getId();

            if (!notifiedUserIds.add(recipientUserId)) {
                continue;
            }

            notificationService.createNotification(
                    recipientUserId,
                    NotificationType.SHIFT_CANCELLED,
                    "Shift cancelled",
                    "A shift assigned to you has been cancelled.",
                    NotificationEntityType.SHIFT,
                    event.shiftId()
            );
        }
    }
}