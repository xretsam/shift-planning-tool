package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.ShiftStatus;
import com.example.shiftplanningtool.shift.assignment.dto.CreateShiftAssignmentRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentResponse;
import com.example.shiftplanningtool.shift.type.ShiftType;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import com.example.shiftplanningtool.support.base.BaseIntegrationTest;
import com.example.shiftplanningtool.support.factory.ContractTestFactory;
import com.example.shiftplanningtool.support.factory.DepartmentTestFactory;
import com.example.shiftplanningtool.support.factory.ShiftTestFactory;
import com.example.shiftplanningtool.support.factory.ShiftTypeTestFactory;
import com.example.shiftplanningtool.support.factory.UserTestFactory;
import com.example.shiftplanningtool.support.fixture.TestDates;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.Contract;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

class ShiftAssignmentServiceIT extends BaseIntegrationTest {

    @Autowired
    private ShiftAssignmentService shiftAssignmentService;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private ShiftTypeRepository shiftTypeRepository;

    @Autowired
    private ShiftRepository shiftRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private ShiftAssignmentRepository shiftAssignmentRepository;

    @MockitoBean
    private AuthorizationService authorizationService;

    @Test
    void createAssignment_shouldPersistAssignmentAndFillShiftWhenCapacityReached() {
        // given
        Department department = departmentRepository.save(
                DepartmentTestFactory.department("Operations")
        );

        ShiftType shiftType = shiftTypeRepository.save(
                ShiftTypeTestFactory.shiftType(
                        department,
                        "Morning Shift",
                        TestDates.MORNING_START,
                        480
                )
        );

        Shift shift = ShiftTestFactory.shift(
                department,
                shiftType,
                TestDates.JULY_10_2025,
                1
        );
        shift.publish();
        shift = shiftRepository.save(shift);

        User assignedUser = userRepository.save(
                UserTestFactory.activeUser(department)
        );

        Contract activeContract = ContractTestFactory.activeContract(
                assignedUser,
                TestDates.JULY_8_2025.minusDays(30),
                TestDates.JULY_10_2025.plusDays(30)
        );
        contractRepository.save(activeContract);

        User assignedBy = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "dispatcher@example.com",
                        999001
                )
        );

        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);

        CreateShiftAssignmentRequest request = new CreateShiftAssignmentRequest();
        request.setShiftId(shift.getId());
        request.setAssignedUserId(assignedUser.getId());

        // when
        ShiftAssignmentResponse response = shiftAssignmentService.createAssignment(request);

        // then
        assertNotNull(response);

        List<ShiftAssignment> assignments = shiftAssignmentRepository.findAll();
        assertEquals(1, assignments.size());

        ShiftAssignment savedAssignment = assignments.get(0);
        assertEquals(shift.getId(), savedAssignment.getShift().getId());
        assertEquals(assignedUser.getId(), savedAssignment.getAssignedUser().getId());
        assertEquals(assignedBy.getId(), savedAssignment.getAssignedBy().getId());
        assertEquals(ShiftAssignmentStatus.ASSIGNED, savedAssignment.getStatus());

        Shift persistedShift = shiftRepository.findById(shift.getId()).orElseThrow();
        assertEquals(ShiftStatus.FILLED, persistedShift.getStatus());
    }

    @Test
    void createAssignment_shouldRejectDuplicateAssignment() {
        // given
        Department department = departmentRepository.save(
                DepartmentTestFactory.department("Operations")
        );

        ShiftType shiftType = shiftTypeRepository.save(
                ShiftTypeTestFactory.shiftType(
                        department,
                        "Morning Shift",
                        TestDates.MORNING_START,
                        480
                )
        );

        Shift shift = ShiftTestFactory.shift(
                department,
                shiftType,
                TestDates.JULY_10_2025,
                2
        );
        shift.publish();
        shift = shiftRepository.save(shift);

        User assignedUser = userRepository.save(
                UserTestFactory.activeUser(department)
        );

        User assignedBy = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "dispatcher@example.com",
                        999001
                )
        );

        contractRepository.save(
                ContractTestFactory.activeContract(
                        assignedUser,
                        TestDates.JULY_8_2025.minusDays(30),
                        TestDates.JULY_10_2025.plusDays(30)
                )
        );

        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);

        CreateShiftAssignmentRequest request = new CreateShiftAssignmentRequest();
        request.setShiftId(shift.getId());
        request.setAssignedUserId(assignedUser.getId());

        // first assignment succeeds
        shiftAssignmentService.createAssignment(request);

        // when
        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftAssignmentService.createAssignment(request)
        );

        // then
        assertEquals(ErrorCode.SHIFT_ASSIGNMENT_ALREADY_EXISTS, ex.getErrorCode());

        List<ShiftAssignment> assignments = shiftAssignmentRepository.findAll();
        assertEquals(1, assignments.size());

        ShiftAssignment persisted = assignments.get(0);
        assertEquals(shift.getId(), persisted.getShift().getId());
        assertEquals(assignedUser.getId(), persisted.getAssignedUser().getId());
        assertEquals(ShiftAssignmentStatus.ASSIGNED, persisted.getStatus());
    }

    @Test
    void createAssignment_shouldRejectWhenCapacityExceeded() {
        // given
        Department department = departmentRepository.save(
                DepartmentTestFactory.department("Operations")
        );

        ShiftType shiftType = shiftTypeRepository.save(
                ShiftTypeTestFactory.shiftType(
                        department,
                        "Morning Shift",
                        TestDates.MORNING_START,
                        480
                )
        );

        Shift shift = ShiftTestFactory.shift(
                department,
                shiftType,
                TestDates.JULY_10_2025,
                1
        );
        shift.publish();
        shift = shiftRepository.save(shift);

        User firstUser = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "worker1@example.com",
                        100001
                )
        );

        User secondUser = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "worker2@example.com",
                        100002
                )
        );

        User assignedBy = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "dispatcher@example.com",
                        999001
                )
        );

        contractRepository.save(
                ContractTestFactory.activeContract(
                        firstUser,
                        TestDates.JULY_8_2025.minusDays(30),
                        TestDates.JULY_10_2025.plusDays(30)
                )
        );

        contractRepository.save(
                ContractTestFactory.activeContract(
                        secondUser,
                        TestDates.JULY_8_2025.minusDays(30),
                        TestDates.JULY_10_2025.plusDays(30)
                )
        );

        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);

        CreateShiftAssignmentRequest firstRequest = new CreateShiftAssignmentRequest();
        firstRequest.setShiftId(shift.getId());
        firstRequest.setAssignedUserId(firstUser.getId());

        CreateShiftAssignmentRequest secondRequest = new CreateShiftAssignmentRequest();
        secondRequest.setShiftId(shift.getId());
        secondRequest.setAssignedUserId(secondUser.getId());

        shiftAssignmentService.createAssignment(firstRequest);

        // when
        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftAssignmentService.createAssignment(secondRequest)
        );

        // then
        assertEquals(ErrorCode.SHIFT_CAPACITY_EXCEEDED, ex.getErrorCode());

        List<ShiftAssignment> assignments = shiftAssignmentRepository.findAll();
        assertEquals(1, assignments.size());
        assertEquals(firstUser.getId(), assignments.get(0).getAssignedUser().getId());

        Shift persistedShift = shiftRepository.findById(shift.getId()).orElseThrow();
        assertEquals(ShiftStatus.FILLED, persistedShift.getStatus());
    }

    @Test
    void createAssignment_shouldRejectWhenOverlapExists() {
        // given
        Department department = departmentRepository.save(
                DepartmentTestFactory.department("Operations")
        );

        ShiftType morningType = shiftTypeRepository.save(
                ShiftTypeTestFactory.shiftType(
                        department,
                        "Morning Shift",
                        TestDates.MORNING_START,
                        480
                )
        );

        ShiftType overlapType = shiftTypeRepository.save(
                ShiftTypeTestFactory.shiftType(
                        department,
                        "Overlap Shift",
                        java.time.LocalTime.of(12, 0),
                        480
                )
        );

        Shift firstShift = ShiftTestFactory.shift(
                department,
                morningType,
                TestDates.JULY_10_2025,
                2
        );
        firstShift.publish();
        firstShift = shiftRepository.save(firstShift);

        Shift secondShift = ShiftTestFactory.shift(
                department,
                overlapType,
                TestDates.JULY_10_2025,
                2
        );
        secondShift.publish();
        secondShift = shiftRepository.save(secondShift);

        User assignedUser = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "worker@example.com",
                        100010
                )
        );

        User assignedBy = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "dispatcher@example.com",
                        999010
                )
        );

        contractRepository.save(
                ContractTestFactory.activeContract(
                        assignedUser,
                        TestDates.JULY_8_2025.minusDays(30),
                        TestDates.JULY_10_2025.plusDays(30)
                )
        );

        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);

        CreateShiftAssignmentRequest firstRequest = new CreateShiftAssignmentRequest();
        firstRequest.setShiftId(firstShift.getId());
        firstRequest.setAssignedUserId(assignedUser.getId());

        CreateShiftAssignmentRequest secondRequest = new CreateShiftAssignmentRequest();
        secondRequest.setShiftId(secondShift.getId());
        secondRequest.setAssignedUserId(assignedUser.getId());

        shiftAssignmentService.createAssignment(firstRequest);

        // when
        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftAssignmentService.createAssignment(secondRequest)
        );

        // then
        assertEquals(ErrorCode.SHIFT_ASSIGNMENT_OVERLAP, ex.getErrorCode());

        List<ShiftAssignment> assignments = shiftAssignmentRepository.findAll();
        assertEquals(1, assignments.size());
        assertEquals(firstShift.getId(), assignments.get(0).getShift().getId());
    }

    @Test
    void cancelAssignment_shouldCancelAssignmentAndReopenShift() {
        // given
        Department department = departmentRepository.save(
                DepartmentTestFactory.department("Operations")
        );

        ShiftType shiftType = shiftTypeRepository.save(
                ShiftTypeTestFactory.shiftType(
                        department,
                        "Morning Shift",
                        TestDates.MORNING_START,
                        480
                )
        );

        Shift shift = ShiftTestFactory.shift(
                department,
                shiftType,
                TestDates.JULY_10_2025,
                1
        );
        shift.publish();
        shift = shiftRepository.save(shift);

        User assignedUser = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "worker@example.com",
                        100020
                )
        );

        User assignedBy = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "dispatcher@example.com",
                        999020
                )
        );

        contractRepository.save(
                ContractTestFactory.activeContract(
                        assignedUser,
                        TestDates.JULY_8_2025.minusDays(30),
                        TestDates.JULY_10_2025.plusDays(30)
                )
        );

        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);

        CreateShiftAssignmentRequest request = new CreateShiftAssignmentRequest();
        request.setShiftId(shift.getId());
        request.setAssignedUserId(assignedUser.getId());

        ShiftAssignmentResponse created = shiftAssignmentService.createAssignment(request);
        assertNotNull(created);

        ShiftAssignment assignment = shiftAssignmentRepository.findAll().get(0);

        // when
        ShiftAssignmentResponse cancelled = shiftAssignmentService.cancelAssignment(assignment.getId());

        // then
        assertNotNull(cancelled);

        ShiftAssignment persistedAssignment = shiftAssignmentRepository.findById(assignment.getId()).orElseThrow();
        assertEquals(ShiftAssignmentStatus.CANCELLED, persistedAssignment.getStatus());

        Shift persistedShift = shiftRepository.findById(shift.getId()).orElseThrow();
        assertEquals(ShiftStatus.OPEN, persistedShift.getStatus());
    }

    @Test
    void declineAssignment_shouldDeclineAssignmentAndReopenShift() {
        // given
        Department department = departmentRepository.save(
                DepartmentTestFactory.department("Operations")
        );

        ShiftType shiftType = shiftTypeRepository.save(
                ShiftTypeTestFactory.shiftType(
                        department,
                        "Morning Shift",
                        TestDates.MORNING_START,
                        480
                )
        );

        Shift shift = ShiftTestFactory.shift(
                department,
                shiftType,
                TestDates.JULY_10_2025,
                1
        );
        shift.publish();
        shift = shiftRepository.save(shift);

        User assignedUser = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "worker@example.com",
                        100030
                )
        );

        User assignedBy = userRepository.save(
                UserTestFactory.activeUserWithEmail(
                        department,
                        "dispatcher@example.com",
                        999030
                )
        );

        contractRepository.save(
                ContractTestFactory.activeContract(
                        assignedUser,
                        TestDates.JULY_8_2025.minusDays(30),
                        TestDates.JULY_10_2025.plusDays(30)
                )
        );

        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);

        CreateShiftAssignmentRequest createRequest = new CreateShiftAssignmentRequest();
        createRequest.setShiftId(shift.getId());
        createRequest.setAssignedUserId(assignedUser.getId());

        shiftAssignmentService.createAssignment(createRequest);

        ShiftAssignment assignment = shiftAssignmentRepository.findAll().get(0);

        // now assigned user becomes acting user for decline
        when(authorizationService.getCurrentUser()).thenReturn(assignedUser);

        // when
        ShiftAssignmentResponse declined = shiftAssignmentService.declineAssignment(assignment.getId());

        // then
        assertNotNull(declined);

        ShiftAssignment persistedAssignment = shiftAssignmentRepository.findById(assignment.getId()).orElseThrow();
        assertEquals(ShiftAssignmentStatus.DECLINED, persistedAssignment.getStatus());

        Shift persistedShift = shiftRepository.findById(shift.getId()).orElseThrow();
        assertEquals(ShiftStatus.OPEN, persistedShift.getStatus());
    }
}