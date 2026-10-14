package com.example.shiftplanningtool.integration;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.security.role.RoleRepository;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignment;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import com.example.shiftplanningtool.support.config.FixedClockTestConfig;
import com.example.shiftplanningtool.support.config.PostgresTestContainerConfig;
import com.example.shiftplanningtool.support.factory.*;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.config.import=",
        "spring.profiles.active=stub-idp,openapi",
        "spring.flyway.enabled=false",
        "app.initialization.default-data-enabled=false",
        "app.initialization.system-admin-enabled=false",
        "app.initialization.dev-data-enabled=false",
        "app.initialization.dev-identity-enabled=false"
})
@AutoConfigureMockMvc
@Import(FixedClockTestConfig.class)
@Transactional
class FrontendIntegrationTest extends PostgresTestContainerConfig {

    @Autowired MockMvc mvc;
    @Autowired DepartmentRepository departments;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired ContractRepository contracts;
    @Autowired ShiftTypeRepository shiftTypes;
    @Autowired ShiftRepository shifts;
    @Autowired ShiftAssignmentRepository assignments;
    @MockitoBean AuthorizationService authorization;

    private Department department;
    private User actor;
    private User colleague;
    private User outsider;
    private Long outsideContractId;

    @BeforeEach
    void setUp() {
        department = departments.save(DepartmentTestFactory.department("Operations"));
        var otherDepartment = departments.save(DepartmentTestFactory.department("Other department"));
        var role = roles.save(RoleTestFactory.role("CUSTOM_SUPERVISOR", 50, 20,
                Set.of(Permission.USER_VIEW, Permission.USER_EDIT, Permission.SHIFT_VIEW, Permission.ROLE_ASSIGN)));
        actor = users.save(UserTestFactory.activeUserWithRoles(department, Set.of(role)));
        colleague = users.save(UserTestFactory.activeUser(department));
        outsider = users.save(UserTestFactory.activeUser(otherDepartment));
        LocalDate from = LocalDate.of(2025, 7, 1);
        LocalDate to = LocalDate.of(2025, 7, 31);
        contracts.save(ContractTestFactory.activeContract(actor, from, to));
        contracts.save(ContractTestFactory.draftContract(colleague, from, to));
        outsideContractId = contracts.save(ContractTestFactory.activeContract(outsider, from, to)).getId();
        when(authorization.getCurrentUser()).thenReturn(actor);
    }

    private MockHttpServletRequestBuilder authenticated(MockHttpServletRequestBuilder request) {
        return request.header("X-Dev-Subject", "integration-test")
                .header("X-Dev-Email", actor.getEmail());
    }

    @Test
    void staffingChangesRecalculatePublishedStatusAndPreserveDrafts() throws Exception {
        var type = shiftTypes.save(ShiftTypeTestFactory.shiftType(department, "Capacity type", LocalTime.of(8, 0), 480));
        var shift = ShiftTestFactory.shift(department, type, LocalDate.of(2025, 7, 20), 1);
        shift.publish();
        shift.markFilled();
        shifts.save(shift);
        assignments.save(new ShiftAssignment(shift, colleague, actor));

        mvc.perform(authenticated(patch("/api/shifts/" + shift.getId()))
                        .contentType("application/json").content("{\"requiredWorkers\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"));
        mvc.perform(authenticated(patch("/api/shifts/" + shift.getId()))
                        .contentType("application/json").content("{\"requiredWorkers\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FILLED"));

        var draft = shifts.save(ShiftTestFactory.shift(department, type, LocalDate.of(2025, 7, 21), 1));
        mvc.perform(authenticated(patch("/api/shifts/" + draft.getId()))
                        .contentType("application/json").content("{\"requiredWorkers\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    @Test
    void shiftTypeDeletionExplainsExistingShiftDependency() throws Exception {
        var type = shiftTypes.save(ShiftTypeTestFactory.shiftType(department, "Used type", LocalTime.of(8, 0), 480));
        var shift = shifts.save(ShiftTestFactory.shift(department, type, LocalDate.of(2025, 7, 20), 1));

        mvc.perform(authenticated(delete("/api/shift-types/" + type.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.message", containsString("Deactivate it instead")));
        org.junit.jupiter.api.Assertions.assertTrue(shiftTypes.existsById(type.getId()));
        org.junit.jupiter.api.Assertions.assertTrue(shifts.existsById(shift.getId()));
    }

    @Test
    void unusedShiftTypeCanBeDeleted() throws Exception {
        var type = shiftTypes.save(ShiftTypeTestFactory.shiftType(department, "Unused type", LocalTime.of(8, 0), 480));
        mvc.perform(authenticated(delete("/api/shift-types/" + type.getId())))
                .andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertFalse(shiftTypes.existsById(type.getId()));
    }

    @Test
    void profileAndPreferenceUpdatesExposeEffectiveCustomRolePermissions() throws Exception {
        mvc.perform(authenticated(get("/api/users/me")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles", containsInAnyOrder("CUSTOM_SUPERVISOR")))
                .andExpect(jsonPath("$.permissions", containsInAnyOrder("USER_VIEW", "USER_EDIT", "SHIFT_VIEW", "ROLE_ASSIGN")))
                .andExpect(jsonPath("$.maxAssignableRoleLevel").value(20));
        mvc.perform(authenticated(patch("/api/users/me/language")).contentType("application/json")
                        .content("{\"preferredLanguage\":\"en\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.maxAssignableRoleLevel").value(20));
        actor.getRoles().clear();
        mvc.perform(authenticated(get("/api/users/me")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions").isEmpty())
                .andExpect(jsonPath("$.maxAssignableRoleLevel").value(0));
    }

    @Test
    void contractPaginationCountsOnlyVisibleDepartmentAndCannotBeBypassedByFilters() throws Exception {
        mvc.perform(authenticated(get("/api/contracts")).param("size", "1").param("sort", "id,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));
        mvc.perform(authenticated(get("/api/contracts")).param("size", "1").param("page", "1").param("sort", "id,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].userId").value(colleague.getId()));
        mvc.perform(authenticated(get("/api/contracts")).param("userId", outsider.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(authenticated(get("/api/contracts")).param("userId", actor.getId().toString())
                        .param("status", "ACTIVE").param("contractType", "FULL_TIME"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(authenticated(get("/api/contracts/" + outsideContractId)))
                .andExpect(status().isForbidden());
        mvc.perform(authenticated(get("/api/contracts/active")).param("userId", outsider.getId().toString()))
                .andExpect(status().isForbidden());
        mvc.perform(authenticated(get("/api/contracts/active")).param("userId", actor.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(actor.getId()));
    }

    @Test
    void globalViewAndAdministratorScopeStillIncludeOtherDepartments() throws Exception {
        for (Permission permission : Set.of(Permission.USER_VIEW_ALL, Permission.SYSTEM_ADMIN)) {
            var role = roles.save(RoleTestFactory.role("GLOBAL_" + permission, 100, 100,
                    Set.of(Permission.USER_VIEW, permission)));
            actor.setRoles(Set.of(role));
            mvc.perform(authenticated(get("/api/contracts")))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalElements").value(3));
            mvc.perform(authenticated(get("/api/contracts")).param("userId", outsider.getId().toString()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalElements").value(1));
        }
    }

    @Test
    void missingDepartmentFailsClosedToOwnContracts() throws Exception {
        when(authorization.getCurrentUser()).thenReturn(actor.toBuilder().department(null).build());
        mvc.perform(authenticated(get("/api/contracts")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].userId").value(actor.getId()));
        mvc.perform(authenticated(get("/api/contracts")).param("userId", outsider.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
        when(authorization.getCurrentUser()).thenReturn(actor.toBuilder().id(null).department(null).build());
        mvc.perform(authenticated(get("/api/contracts")))
                .andExpect(status().isForbidden());
    }

    @Test
    void shiftAndAssignmentResponsesHaveUtcOffsetsAndCorrectOvernightEnd() throws Exception {
        var type = shiftTypes.save(ShiftTypeTestFactory.shiftType(department, "Night", LocalTime.of(22, 0), 480));
        var shift = shifts.save(new Shift(department, type, LocalDate.of(2025, 7, 8), 2, null));
        var assignment = assignments.save(new ShiftAssignment(shift, actor, actor));
        mvc.perform(authenticated(get("/api/shifts/" + shift.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeZone").value("UTC"))
                .andExpect(jsonPath("$.startDateTime").value("2025-07-08T22:00:00Z"))
                .andExpect(jsonPath("$.endDateTime").value("2025-07-09T06:00:00Z"));
        mvc.perform(authenticated(get("/api/shift-assignments/" + assignment.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeZone").value("UTC"))
                .andExpect(jsonPath("$.shiftStartDateTime").value("2025-07-08T22:00:00Z"))
                .andExpect(jsonPath("$.shiftEndDateTime").value("2025-07-09T06:00:00Z"));
        mvc.perform(authenticated(get("/api/shift-types/" + type.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeZone").value("UTC"));
    }

    @Test
    void openApiIncludesAuthorizationAndSchedulingContract() throws Exception {
        var response = mvc.perform(get("/v3/api-docs/spt-api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components.schemas.UserResponse.required", containsInAnyOrder("permissions", "maxAssignableRoleLevel")))
                .andExpect(jsonPath("$.components.schemas.UserResponse.properties.permissions.items.enum").isArray())
                .andExpect(jsonPath("$.components.schemas.ShiftResponse.properties.startDateTime.format").value("date-time"))
                .andExpect(jsonPath("$.components.schemas.ShiftAssignmentResponse.properties.shiftEndDateTime.format").value("date-time"))
                .andReturn().getResponse().getContentAsString();
        // Export the real generated contract for frontend type regeneration, without
        // connecting to or restarting the developer's running backend.
        Files.writeString(Path.of("target/openapi.json"), response);
    }
}
