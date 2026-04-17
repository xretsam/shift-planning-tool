package com.example.shiftplanningtool.audit;

import com.example.shiftplanningtool.audit.dto.AuditLogResponse;
import org.springframework.stereotype.Component;

@Component
public class AuditLogMapper {

    public AuditLogResponse toResponse(AuditLog auditLog) {
        return AuditLogResponse.builder()
                .id(auditLog.getId())
                .actionType(auditLog.getActionType())
                .entityType(auditLog.getEntityType())
                .entityId(auditLog.getEntityId())
                .actorUserId(auditLog.getActorUserId())
                .message(auditLog.getMessage())
                .createdAt(auditLog.getCreatedAt())
                .build();
    }
}