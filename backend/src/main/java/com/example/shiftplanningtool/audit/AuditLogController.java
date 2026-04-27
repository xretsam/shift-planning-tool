package com.example.shiftplanningtool.audit;

import com.example.shiftplanningtool.audit.dto.AuditLogResponse;
import com.example.shiftplanningtool.common.dto.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/audit-logs")
@RequiredArgsConstructor
public class AuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping("/{id}")
    public AuditLogResponse getAuditLogById(@PathVariable Long id) {
        return auditLogService.getById(id);
    }

    @GetMapping
    public PageResponse<AuditLogResponse> getAuditLogs(
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        return auditLogService.getAll(pageable);
    }
}