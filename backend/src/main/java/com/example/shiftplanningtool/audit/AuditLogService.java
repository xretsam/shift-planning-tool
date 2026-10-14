package com.example.shiftplanningtool.audit;

import com.example.shiftplanningtool.audit.dto.AuditLogResponse;
import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Transactional
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final AuditLogMapper auditLogMapper;
    private final AuthorizationService authorizationService;

    @Transactional(Transactional.TxType.REQUIRES_NEW)
    public void write(
            AuditActionType actionType,
            AuditEntityType entityType,
            Long entityId,
            Long actorUserId,
            String message
    ) {
        AuditLog auditLog = new AuditLog(
                actionType,
                entityType,
                entityId,
                actorUserId,
                message
        );

        auditLogRepository.save(auditLog);
    }

    public AuditLogResponse getById(Long id) {
        authorizationService.requirePermission(Permission.AUDIT_LOG_VIEW);

        AuditLog auditLog = auditLogRepository.findById(id)
                .orElseThrow(() -> ApplicationException.entityNotFound("AuditLog", "id", id));

        return auditLogMapper.toResponse(auditLog);
    }

    public PageResponse<AuditLogResponse> getAll(Pageable pageable) {
        authorizationService.requirePermission(Permission.AUDIT_LOG_VIEW);

        validatePageable(pageable);

        var page = auditLogRepository.findAll(pageable)
                .map(auditLogMapper::toResponse);

        return PageResponse.from(page);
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
