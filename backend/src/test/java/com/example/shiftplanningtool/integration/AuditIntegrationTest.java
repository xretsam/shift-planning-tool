package com.example.shiftplanningtool.integration;

import com.example.shiftplanningtool.audit.*;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.shift.event.ShiftCreatedEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentDeclinedEvent;
import com.example.shiftplanningtool.support.config.PostgresTestContainerConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.config.import=", "spring.profiles.active=stub-idp,openapi", "spring.flyway.enabled=false",
        "app.initialization.default-data-enabled=false", "app.initialization.system-admin-enabled=false",
        "app.initialization.dev-data-enabled=false", "app.initialization.dev-identity-enabled=false",
        "logging.level.root=WARN", "logging.level.org.hibernate.SQL=OFF"
})
@AutoConfigureMockMvc
class AuditIntegrationTest extends PostgresTestContainerConfig {
    @Autowired AuditLogRepository logs;
    @Autowired ApplicationEventPublisher events;
    @Autowired PlatformTransactionManager transactions;
    @Autowired MockMvc mvc;
    @MockitoBean AuthorizationService authorization;

    @Test
    void committedEventsPersistAuditWithAvailableActorAndNewestFirstPaging() throws Exception {
        long entity = System.nanoTime();
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            events.publishEvent(new ShiftCreatedEvent(entity));
            events.publishEvent(new ShiftAssignmentDeclinedEvent(entity + 1, entity, 41L));
        });
        var entries = logs.findAll().stream().filter(log -> log.getEntityId() == entity || log.getEntityId() == entity + 1).toList();
        assertEquals(2, entries.size(), "After-commit audit entries must persist in a new transaction");
        var assignment = entries.stream().filter(log -> log.getEntityType() == AuditEntityType.SHIFT_ASSIGNMENT).findFirst().orElseThrow();
        assertEquals(41L, assignment.getActorUserId());
        mvc.perform(get("/api/audit-logs").param("size", "1").param("sort", "id,desc")
                .header("X-Dev-Subject", "audit-test").header("X-Dev-Email", "audit@spt.local"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").value(assignment.getId()));
        mvc.perform(get("/api/audit-logs/" + assignment.getId())
                .header("X-Dev-Subject", "audit-test").header("X-Dev-Email", "audit@spt.local"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.actorUserId").value(41));
        verify(authorization, times(2)).requirePermission(Permission.AUDIT_LOG_VIEW);
    }

    @Test
    void rolledBackEventsLeaveNoAuditEntry() {
        long entity = System.nanoTime();
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            events.publishEvent(new ShiftCreatedEvent(entity));
            status.setRollbackOnly();
        });
        assertTrue(logs.findAll().stream().noneMatch(log -> log.getEntityId() == entity));
    }

    @Test
    void permissionIsRequiredForBothListAndDetails() throws Exception {
        doThrow(new AccessDeniedException("Missing audit permission")).when(authorization).requirePermission(Permission.AUDIT_LOG_VIEW);
        mvc.perform(get("/api/audit-logs").header("X-Dev-Subject", "audit-test").header("X-Dev-Email", "audit@spt.local"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/audit-logs/1").header("X-Dev-Subject", "audit-test").header("X-Dev-Email", "audit@spt.local"))
                .andExpect(status().isForbidden());
    }
}
