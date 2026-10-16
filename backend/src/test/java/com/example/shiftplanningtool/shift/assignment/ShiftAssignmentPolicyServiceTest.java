package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftStatus;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.security.auth.AuthorizationOverridePolicy;
import com.example.shiftplanningtool.security.auth.EffectiveAuthorizationProfileResolver;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.contract.Contract;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import com.example.shiftplanningtool.user.contract.ContractStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShiftAssignmentPolicyServiceTest {

    private static final Instant FIXED_INSTANT = Instant.parse("2025-06-15T10:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(FIXED_INSTANT, ZoneOffset.UTC);
    private static final LocalDateTime NOW = LocalDateTime.ofInstant(FIXED_INSTANT, ZoneOffset.UTC);

    @Mock
    private ShiftAssignmentRepository shiftAssignmentRepository;

    @Mock
    private ContractRepository contractRepository;

    @Mock
    private Shift shift;

    @Mock
    private Shift existingShift;

    @Mock
    private ShiftAssignment assignment;

    @Mock
    private ShiftAssignment existingAssignment;

    @Mock
    private User user;

    @Mock
    private User assignedUser;

    @Mock
    private Department userDepartment;

    @Mock
    private Department shiftDepartment;

    private ShiftAssignmentPolicyService service;

    @BeforeEach
    void setUp() {
        service = new ShiftAssignmentPolicyService(
                shiftAssignmentRepository,
                contractRepository,
                FIXED_CLOCK
        );
    }

    @Test
    void givenCancelledShift_whenValidateCanAssign_thenThrows() {
        stubAvailableCapacity();
        when(shift.getStatus()).thenReturn(ShiftStatus.CANCELLED);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ALREADY_CANCELLED);
        verifyNoInteractions(contractRepository);
        verify(shiftAssignmentRepository).countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED);
        verifyNoMoreInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenShiftIsNotOpen_whenValidateCanAssign_thenThrows() {
        stubAvailableCapacity();
        when(shift.getStatus()).thenReturn(ShiftStatus.DRAFT);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_NOT_OPEN);
        verifyNoInteractions(contractRepository);
        verify(shiftAssignmentRepository).countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED);
        verifyNoMoreInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenShiftAlreadyStarted_whenValidateCanAssign_thenThrows() {
        stubAvailableCapacity();
        when(shift.getStatus()).thenReturn(ShiftStatus.OPEN);
        when(shift.getStartDateTime()).thenReturn(NOW);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ALREADY_STARTED);
        verifyNoInteractions(contractRepository);
        verify(shiftAssignmentRepository).countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED);
        verifyNoMoreInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenUserInactive_whenValidateCanAssign_thenThrows() {
        stubOpenFutureShift();
        when(user.getActive()).thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.USER_INACTIVE);
        verifyNoInteractions(contractRepository);
        verify(shiftAssignmentRepository).countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED);
        verifyNoMoreInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenUserDepartmentMismatch_whenValidateCanAssign_thenThrows() {
        stubOpenFutureShift();
        when(user.getActive()).thenReturn(true);
        when(user.getDepartment()).thenReturn(userDepartment);
        when(shift.getDepartment()).thenReturn(shiftDepartment);
        when(userDepartment.getId()).thenReturn(1L);
        when(shiftDepartment.getId()).thenReturn(2L);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.USER_DEPARTMENT_MISMATCH);
        verifyNoInteractions(contractRepository);
        verify(shiftAssignmentRepository).countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED);
        verifyNoMoreInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenNoActiveContract_whenValidateCanAssign_thenThrows() {
        stubOpenFutureShift();
        stubEligibleUserAndShiftDate();

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L,
                ContractStatus.ACTIVE,
                LocalDate.of(2025, 6, 20),
                LocalDate.of(2025, 6, 20)
        )).thenReturn(Optional.empty());

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.CONTRACT_NOT_ACTIVE);
        verify(shiftAssignmentRepository).countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED);
        verifyNoMoreInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenDuplicateAssignmentExists_whenValidateCanAssign_thenThrows() {
        stubOpenFutureShift();
        stubEligibleUserAndShiftDate();
        stubActiveContract();

        when(shift.getId()).thenReturn(100L);
        when(user.getId()).thenReturn(200L);
        when(shiftAssignmentRepository.existsByShiftIdAndAssignedUserId(100L, 200L)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ASSIGNMENT_ALREADY_EXISTS);
    }

    @Test
    void givenCapacityExceeded_whenValidateCanAssign_thenThrows() {
        when(shift.getId()).thenReturn(100L);
        when(shift.getRequiredWorkers()).thenReturn(2);
        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(2L);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_CAPACITY_EXCEEDED);
    }

    @Test
    void givenOverlappingAssignedShiftExists_whenValidateCanAssign_thenThrows() {
        stubOpenFutureShift();
        stubEligibleUserAndShiftDate();
        stubActiveContract();

        when(shift.getId()).thenReturn(100L);
        when(user.getId()).thenReturn(200L);
        when(shift.getRequiredWorkers()).thenReturn(3);
        when(shift.getDate()).thenReturn(LocalDate.of(2025, 6, 20));
        when(shift.getStartDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 10, 0));
        when(shift.getEndDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 18, 0));

        when(shiftAssignmentRepository.existsByShiftIdAndAssignedUserId(100L, 200L)).thenReturn(false);
        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(1L);

        when(existingAssignment.getShift()).thenReturn(existingShift);
        when(existingShift.getStatus()).thenReturn(ShiftStatus.OPEN);
        when(existingShift.getStartDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 17, 0));
        when(existingShift.getEndDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 22, 0));

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatusAndShift_DateBetween(
                200L,
                ShiftAssignmentStatus.ASSIGNED,
                LocalDate.of(2025, 6, 19),
                LocalDate.of(2025, 6, 21)
        )).thenReturn(List.of(existingAssignment));

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanAssign(shift, user)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ASSIGNMENT_OVERLAP);
    }

    @Test
    void givenOverlappingCancelledShiftExists_whenValidateCanAssign_thenIgnoresCancelledShift() {
        stubOpenFutureShift();
        stubEligibleUserAndShiftDate();
        stubActiveContract();

        when(shift.getId()).thenReturn(100L);
        when(user.getId()).thenReturn(200L);
        when(shift.getRequiredWorkers()).thenReturn(3);
        when(shift.getDate()).thenReturn(LocalDate.of(2025, 6, 20));
        when(shift.getStartDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 10, 0));
        when(shift.getEndDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 18, 0));

        when(shiftAssignmentRepository.existsByShiftIdAndAssignedUserId(100L, 200L)).thenReturn(false);
        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(1L);

        when(existingAssignment.getShift()).thenReturn(existingShift);
        when(existingShift.getStatus()).thenReturn(ShiftStatus.CANCELLED);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatusAndShift_DateBetween(
                200L,
                ShiftAssignmentStatus.ASSIGNED,
                LocalDate.of(2025, 6, 19),
                LocalDate.of(2025, 6, 21)
        )).thenReturn(List.of(existingAssignment));

        assertDoesNotThrow(() -> service.validateCanAssign(shift, user));
    }

    @Test
    void givenExistingShiftEndsExactlyWhenCandidateStarts_whenValidateCanAssign_thenNoOverlap() {
        stubOpenFutureShift();
        stubEligibleUserAndShiftDate();
        stubActiveContract();

        when(shift.getId()).thenReturn(100L);
        when(user.getId()).thenReturn(200L);
        when(shift.getRequiredWorkers()).thenReturn(3);
        when(shift.getDate()).thenReturn(LocalDate.of(2025, 6, 20));
        when(shift.getStartDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 10, 0));
        when(shift.getEndDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 18, 0));

        when(shiftAssignmentRepository.existsByShiftIdAndAssignedUserId(100L, 200L)).thenReturn(false);
        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(1L);

        when(existingAssignment.getShift()).thenReturn(existingShift);
        when(existingShift.getStatus()).thenReturn(ShiftStatus.OPEN);
        when(existingShift.getStartDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 6, 0));
        when(existingShift.getEndDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 10, 0));

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatusAndShift_DateBetween(
                200L,
                ShiftAssignmentStatus.ASSIGNED,
                LocalDate.of(2025, 6, 19),
                LocalDate.of(2025, 6, 21)
        )).thenReturn(List.of(existingAssignment));

        assertDoesNotThrow(() -> service.validateCanAssign(shift, user));
    }

    @Test
    void givenAllRulesPass_whenValidateCanAssign_thenAllowed() {
        stubOpenFutureShift();
        stubEligibleUserAndShiftDate();
        stubActiveContract();

        when(shift.getId()).thenReturn(100L);
        when(user.getId()).thenReturn(200L);
        when(shift.getRequiredWorkers()).thenReturn(3);
        when(shiftAssignmentRepository.existsByShiftIdAndAssignedUserId(100L, 200L)).thenReturn(false);
        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(1L);

        when(shift.getDate()).thenReturn(LocalDate.of(2025, 6, 20));
        when(shiftAssignmentRepository.findByAssignedUserIdAndStatusAndShift_DateBetween(
                200L,
                ShiftAssignmentStatus.ASSIGNED,
                LocalDate.of(2025, 6, 19),
                LocalDate.of(2025, 6, 21)
        )).thenReturn(List.of());

        when(shift.getStartDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 10, 0));
        when(shift.getEndDateTime()).thenReturn(LocalDateTime.of(2025, 6, 20, 18, 0));

        assertDoesNotThrow(() -> service.validateCanAssign(shift, user));
    }

    @Test
    void givenAssignmentNotAssigned_whenValidateCanDecline_thenThrows() {
        when(assignment.getStatus()).thenReturn(ShiftAssignmentStatus.DECLINED);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanDecline(assignment)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ASSIGNMENT_ALREADY_PROCESSED);
    }

    @Test
    void givenActingUserIsNotAssignedUser_whenCheckingDeclineAccess_thenThrows() {
        var actor = User.builder().id(200L).active(true).build();
        var access = new ShiftAssignmentAccessPolicy(new AuthorizationOverridePolicy(), new EffectiveAuthorizationProfileResolver());
        when(assignment.getAssignedUser()).thenReturn(assignedUser);
        when(assignedUser.getId()).thenReturn(300L);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> access.ensureCanDeclineAssignment(actor, assignment)
        );

        assertErrorCode(ex, ErrorCode.ACCESS_DENIED);
    }

    @Test
    void givenShiftAlreadyStarted_whenValidateCanDecline_thenThrows() {
        when(assignment.getStatus()).thenReturn(ShiftAssignmentStatus.ASSIGNED);
        when(assignment.getShift()).thenReturn(shift);
        when(shift.getStartDateTime()).thenReturn(NOW);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanDecline(assignment)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ALREADY_STARTED);
    }

    @Test
    void givenFutureAssignedAssignment_whenValidateCanDecline_thenAllowed() {
        when(assignment.getStatus()).thenReturn(ShiftAssignmentStatus.ASSIGNED);
        when(assignment.getShift()).thenReturn(shift);
        when(shift.getStartDateTime()).thenReturn(NOW.plusHours(2));

        assertDoesNotThrow(() -> service.validateCanDecline(assignment));
    }

    @Test
    void givenAssignmentNotAssigned_whenValidateCanCancel_thenThrows() {
        when(assignment.getStatus()).thenReturn(ShiftAssignmentStatus.CANCELLED);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanCancel(assignment)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ASSIGNMENT_ALREADY_PROCESSED);
    }

    @Test
    void givenShiftAlreadyStarted_whenValidateCanCancel_thenThrows() {
        when(assignment.getStatus()).thenReturn(ShiftAssignmentStatus.ASSIGNED);
        when(assignment.getShift()).thenReturn(shift);
        when(shift.getStartDateTime()).thenReturn(NOW);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.validateCanCancel(assignment)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ALREADY_STARTED);
    }

    @Test
    void givenFutureAssignedAssignment_whenValidateCanCancel_thenAllowed() {
        when(assignment.getStatus()).thenReturn(ShiftAssignmentStatus.ASSIGNED);
        when(assignment.getShift()).thenReturn(shift);
        when(shift.getStartDateTime()).thenReturn(NOW.plusHours(1));

        assertDoesNotThrow(() -> service.validateCanCancel(assignment));
    }

    private void stubAvailableCapacity() {
        when(shift.getId()).thenReturn(100L);
        when(shift.getRequiredWorkers()).thenReturn(3);
    }

    private void stubOpenFutureShift() {
        stubAvailableCapacity();
        when(shift.getStatus()).thenReturn(ShiftStatus.OPEN);
        when(shift.getStartDateTime()).thenReturn(NOW.plusDays(1));
    }

    private void stubEligibleUserAndShiftDate() {
        when(user.getActive()).thenReturn(true);
        when(user.getDepartment()).thenReturn(userDepartment);
        when(shift.getDepartment()).thenReturn(shiftDepartment);
        when(userDepartment.getId()).thenReturn(1L);
        when(shiftDepartment.getId()).thenReturn(1L);

        when(user.getId()).thenReturn(200L);
        when(shift.getDate()).thenReturn(LocalDate.of(2025, 6, 20));
    }

    private void stubActiveContract() {
        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L,
                ContractStatus.ACTIVE,
                LocalDate.of(2025, 6, 20),
                LocalDate.of(2025, 6, 20)
        )).thenReturn(Optional.of(mock(Contract.class)));
    }

    private void assertErrorCode(ApplicationException ex, ErrorCode expected) {
        assertEquals(expected, ex.getErrorCode());
    }
}