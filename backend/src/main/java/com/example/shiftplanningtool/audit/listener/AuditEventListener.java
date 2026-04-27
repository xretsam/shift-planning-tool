package com.example.shiftplanningtool.audit.listener;

import com.example.shiftplanningtool.audit.AuditActionType;
import com.example.shiftplanningtool.audit.AuditEntityType;
import com.example.shiftplanningtool.audit.AuditLogService;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCancelledEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCreatedEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentDeclinedEvent;
import com.example.shiftplanningtool.shift.event.ShiftCancelledEvent;
import com.example.shiftplanningtool.shift.event.ShiftCreatedEvent;
import com.example.shiftplanningtool.shift.event.ShiftPublishedEvent;
import com.example.shiftplanningtool.user.contract.event.ContractChangedEvent;
import com.example.shiftplanningtool.user.event.UserDeactivatedEvent;
import com.example.shiftplanningtool.user.event.UserDepartmentChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class AuditEventListener {

    private final AuditLogService auditLogService;

    @TransactionalEventListener
    public void onUserDeactivated(UserDeactivatedEvent event) {
        auditLogService.write(
                AuditActionType.USER_DEACTIVATED,
                AuditEntityType.USER,
                event.userId(),
                null,
                "User deactivated"
        );
    }

    @TransactionalEventListener
    public void onUserDepartmentChanged(UserDepartmentChangedEvent event) {
        auditLogService.write(
                AuditActionType.USER_DEPARTMENT_CHANGED,
                AuditEntityType.USER,
                event.userId(),
                null,
                "User department changed from %s to %s"
                        .formatted(event.oldDepartmentId(), event.newDepartmentId())
        );
    }

    @TransactionalEventListener
    public void onContractChanged(ContractChangedEvent event) {
        auditLogService.write(
                AuditActionType.CONTRACT_CHANGED,
                AuditEntityType.CONTRACT,
                event.contractId(),
                null,
                "Contract changed for user %s".formatted(event.userId())
        );
    }

    @TransactionalEventListener
    public void onShiftCreated(ShiftCreatedEvent event) {
        auditLogService.write(
                AuditActionType.SHIFT_CREATED,
                AuditEntityType.SHIFT,
                event.shiftId(),
                null,
                "Shift created"
        );
    }

    @TransactionalEventListener
    public void onShiftPublished(ShiftPublishedEvent event) {
        auditLogService.write(
                AuditActionType.SHIFT_PUBLISHED,
                AuditEntityType.SHIFT,
                event.shiftId(),
                null,
                "Shift published"
        );
    }

    @TransactionalEventListener
    public void onShiftCancelled(ShiftCancelledEvent event) {
        auditLogService.write(
                AuditActionType.SHIFT_CANCELLED,
                AuditEntityType.SHIFT,
                event.shiftId(),
                null,
                "Shift cancelled"
        );
    }

    @TransactionalEventListener
    public void onShiftAssignmentCreated(ShiftAssignmentCreatedEvent event) {
        auditLogService.write(
                AuditActionType.SHIFT_ASSIGNMENT_CREATED,
                AuditEntityType.SHIFT_ASSIGNMENT,
                event.assignmentId(),
                event.assignedByUserId(),
                "Shift assignment created for user %s on shift %s"
                        .formatted(event.assignedUserId(), event.shiftId())
        );
    }

    @TransactionalEventListener
    public void onShiftAssignmentDeclined(ShiftAssignmentDeclinedEvent event) {
        auditLogService.write(
                AuditActionType.SHIFT_ASSIGNMENT_DECLINED,
                AuditEntityType.SHIFT_ASSIGNMENT,
                event.assignmentId(),
                event.assignedUserId(),
                "Shift assignment declined for shift %s"
                        .formatted(event.shiftId())
        );
    }

    @TransactionalEventListener
    public void onShiftAssignmentCancelled(ShiftAssignmentCancelledEvent event) {
        auditLogService.write(
                AuditActionType.SHIFT_ASSIGNMENT_CANCELLED,
                AuditEntityType.SHIFT_ASSIGNMENT,
                event.assignmentId(),
                null,
                "Shift assignment cancelled for user %s on shift %s"
                        .formatted(event.assignedUserId(), event.shiftId())
        );
    }
}