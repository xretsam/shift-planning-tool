package com.example.shiftplanningtool.integration;

import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.notification.NotificationRepository;
import com.example.shiftplanningtool.notification.NotificationType;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignment;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCreatedEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCancelledEvent;
import com.example.shiftplanningtool.shift.event.ShiftCancelledEvent;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import com.example.shiftplanningtool.support.config.PostgresTestContainerConfig;
import com.example.shiftplanningtool.support.factory.DepartmentTestFactory;
import com.example.shiftplanningtool.support.factory.UserTestFactory;
import com.example.shiftplanningtool.support.factory.ShiftTypeTestFactory;
import com.example.shiftplanningtool.support.factory.ShiftTestFactory;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.config.import=", "spring.profiles.active=stub-idp,openapi", "spring.flyway.enabled=false",
        "app.initialization.default-data-enabled=false", "app.initialization.system-admin-enabled=false",
        "app.initialization.dev-data-enabled=false", "app.initialization.dev-identity-enabled=false",
        "logging.level.root=WARN", "logging.level.org.hibernate.SQL=OFF"
})
@AutoConfigureMockMvc
class NotificationIntegrationTest extends PostgresTestContainerConfig {
    @Autowired MockMvc mvc;
    @Autowired DepartmentRepository departments;
    @Autowired UserRepository users;
    @Autowired NotificationRepository notifications;
    @Autowired ShiftRepository shifts;
    @Autowired ShiftTypeRepository shiftTypes;
    @Autowired ShiftAssignmentRepository assignments;
    @Autowired ApplicationEventPublisher events;
    @Autowired PlatformTransactionManager transactionManager;
    @MockitoBean AuthorizationService authorization;
    private User recipient;
    private User outsider;

    @BeforeEach
    void setUp() {
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            var department = departments.save(DepartmentTestFactory.department("Notifications " + System.nanoTime()));
            recipient = users.save(UserTestFactory.activeUser(department));
            outsider = users.save(UserTestFactory.activeUser(department));
        });
        when(authorization.getCurrentUser()).thenReturn(recipient);
    }

    private void publish(boolean rollback) {
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            events.publishEvent(new ShiftAssignmentCreatedEvent(101L, 201L, recipient.getId(), outsider.getId()));
            if (rollback) status.setRollbackOnly();
        });
    }

    @Test
    void committedAssignmentEventPersistsNotificationAndReadIsIdempotent() throws Exception {
        publish(false);
        var page = notifications.findByRecipientUserIdOrderByCreatedAtDesc(recipient.getId(), PageRequest.of(0, 20));
        assertEquals(1, page.getTotalElements(), "The after-commit listener must persist its notification in a new transaction");
        var notification = page.getContent().getFirst();
        mvc.perform(get("/api/notifications").param("userId", recipient.getId().toString())
                        .header("X-Dev-Subject", "notification-test").header("X-Dev-Email", recipient.getEmail()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].read").value(false))
                .andExpect(jsonPath("$.content[0].relatedEntityId").value(101));
        mvc.perform(post("/api/notifications/" + notification.getId() + "/read")
                        .header("X-Dev-Subject", "notification-test").header("X-Dev-Email", recipient.getEmail()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.read").value(true));
        var firstRead = notifications.findById(notification.getId()).orElseThrow().getReadAt();
        mvc.perform(post("/api/notifications/" + notification.getId() + "/read")
                        .header("X-Dev-Subject", "notification-test").header("X-Dev-Email", recipient.getEmail()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.read").value(true));
        assertEquals(firstRead, notifications.findById(notification.getId()).orElseThrow().getReadAt());
    }

    @Test
    void committedCancellationEventsPersistAssignmentAndShiftUpdates() {
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            var department = departments.findById(recipient.getDepartment().getId()).orElseThrow();
            var type = shiftTypes.save(ShiftTypeTestFactory.shiftType(department, "Night", LocalTime.of(22, 0), 480));
            var shift = shifts.save(ShiftTestFactory.shift(department, type, LocalDate.of(2030, 11, 15), 1));
            var assignment = new ShiftAssignment(shift, recipient, outsider);
            assignment.cancel();
            assignments.save(assignment);
            events.publishEvent(new ShiftAssignmentCancelledEvent(assignment.getId(), shift.getId(), recipient.getId()));
            events.publishEvent(new ShiftCancelledEvent(shift.getId()));
        });
        var delivered = notifications.findByRecipientUserIdOrderByCreatedAtDesc(recipient.getId(), PageRequest.of(0, 20));
        assertEquals(2, delivered.getTotalElements());
        assertEquals(Set.of(NotificationType.SHIFT_ASSIGNMENT_CANCELLED, NotificationType.SHIFT_CANCELLED),
                delivered.stream().map(notification -> notification.getType()).collect(Collectors.toSet()));
    }

    @Test
    void rollbackDoesNotDeliverNotification() {
        publish(true);
        assertEquals(0, notifications.findByRecipientUserIdOrderByCreatedAtDesc(recipient.getId(), PageRequest.of(0, 20)).getTotalElements());
    }

    @Test
    void otherAccountsCannotReadOrUpdateTheRecipientsNotification() throws Exception {
        publish(false);
        var notification = notifications.findByRecipientUserIdOrderByCreatedAtDesc(recipient.getId(), PageRequest.of(0, 20)).getContent().getFirst();
        when(authorization.getCurrentUser()).thenReturn(outsider);
        mvc.perform(get("/api/notifications").param("userId", recipient.getId().toString())
                        .header("X-Dev-Subject", "other-account").header("X-Dev-Email", outsider.getEmail()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/notifications/" + notification.getId())
                        .header("X-Dev-Subject", "other-account").header("X-Dev-Email", outsider.getEmail()))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/notifications/" + notification.getId() + "/read")
                        .header("X-Dev-Subject", "other-account").header("X-Dev-Email", outsider.getEmail()))
                .andExpect(status().isForbidden());
        assertFalse(notifications.findById(notification.getId()).orElseThrow().isRead());
    }
}
