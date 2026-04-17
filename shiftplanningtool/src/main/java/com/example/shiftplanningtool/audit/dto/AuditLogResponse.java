package com.example.shiftplanningtool.audit.dto;

import com.example.shiftplanningtool.audit.AuditActionType;
import com.example.shiftplanningtool.audit.AuditEntityType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class AuditLogResponse {

    private Long id;
    private AuditActionType actionType;
    private AuditEntityType entityType;
    private Long entityId;
    private Long actorUserId;
    private String message;
    private LocalDateTime createdAt;
}