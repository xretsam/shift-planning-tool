package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftStatusManager;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.Contract;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import com.example.shiftplanningtool.user.contract.ContractStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.*;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AssignmentConsistencyServiceTest {

    private static final Instant FIXED_INSTANT = Instant.parse("2025-07-08T10:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(FIXED_INSTANT, ZoneOffset.UTC);
    private static final LocalDateTime NOW = LocalDateTime.ofInstant(FIXED_INSTANT, ZoneOffset.UTC);

    @Mock
    private ShiftAssignmentRepository shiftAssignmentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ContractRepository contractRepository;
    @Mock
    private ShiftStatusManager shiftStatusManager;

    @Mock
    private User user;

    @Mock
    private ShiftAssignment assignment1;
    @Mock
    private ShiftAssignment assignment2;

    @Mock
    private Shift shift1;
    @Mock
    private Shift shift2;

    @Mock
    private Contract contract;

    private AssignmentConsistencyService service;

    @BeforeEach
    void setUp() {
        service = new AssignmentConsistencyService(
                shiftAssignmentRepository,
                userRepository,
                contractRepository,
                shiftStatusManager,
                FIXED_CLOCK
        );
    }

    @Test
    void givenUserNotFound_whenRevalidateFutureAssignmentsForUser_thenReturnsWithoutFurtherWork() {
        when(userRepository.findById(200L)).thenReturn(Optional.empty());

        service.revalidateFutureAssignmentsForUser(200L);

        verify(userRepository).findById(200L);
        verifyNoInteractions(shiftAssignmentRepository, contractRepository, shiftStatusManager);
    }

    @Test
    void givenUserHasNoAssignedAssignments_whenRevalidateFutureAssignmentsForUser_thenDoesNothing() {
        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of());

        service.revalidateFutureAssignmentsForUser(200L);

        verify(shiftAssignmentRepository).findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED);
        verify(shiftAssignmentRepository, never()).saveAll(anyList());
        verifyNoInteractions(contractRepository, shiftStatusManager);
    }

    @Test
    void givenAssignmentStartsExactlyNow_whenRevalidateFutureAssignmentsForUser_thenSkipsIt() {
        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1));
        when(assignment1.getShift()).thenReturn(shift1);
        when(shift1.getStartDateTime()).thenReturn(NOW);

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1, never()).cancel();
        verify(shiftAssignmentRepository, never()).saveAll(anyList());
        verifyNoInteractions(contractRepository, shiftStatusManager);
    }

    @Test
    void givenFutureAssignmentAndUserStillEligible_whenRevalidateFutureAssignmentsForUser_thenKeepsAssignment() {
        LocalDate shiftDate = LocalDate.of(2025, 7, 10);

        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(200L);
        when(user.getActive()).thenReturn(true);

        var userDepartment = mock(Department.class);
        var shiftDepartment = mock(Department.class);

        when(user.getDepartment()).thenReturn(userDepartment);
        when(userDepartment.getId()).thenReturn(1L);
        when(shift1.getDepartment()).thenReturn(shiftDepartment);
        when(shiftDepartment.getId()).thenReturn(1L);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1));

        when(assignment1.getShift()).thenReturn(shift1);
        when(shift1.getStartDateTime()).thenReturn(NOW.plusDays(1));
        when(shift1.getDate()).thenReturn(shiftDate);

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, shiftDate, shiftDate
        )).thenReturn(Optional.of(contract));

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1, never()).cancel();
        verify(shiftAssignmentRepository, never()).saveAll(anyList());
        verifyNoInteractions(shiftStatusManager);
    }

    @Test
    void givenFutureAssignmentAndUserInactive_whenRevalidateFutureAssignmentsForUser_thenCancelsAssignmentAndRecalculatesShift() {
        LocalDate shiftDate = LocalDate.of(2025, 7, 10);

        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(200L);
        when(user.getActive()).thenReturn(false);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1));

        when(assignment1.getShift()).thenReturn(shift1);
        when(shift1.getStartDateTime()).thenReturn(NOW.plusDays(1));
        when(shift1.getDate()).thenReturn(shiftDate);

        when(user.getDepartment()).thenReturn(null);

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, shiftDate, shiftDate
        )).thenReturn(Optional.of(contract));

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1).cancel();
        verify(shiftAssignmentRepository).saveAll(List.of(assignment1));
        verify(shiftStatusManager).recalculateStatus(shift1);
    }

    @Test
    void givenFutureAssignmentAndDepartmentMismatch_whenRevalidateFutureAssignmentsForUser_thenCancelsAssignmentAndRecalculatesShift() {
        LocalDate shiftDate = LocalDate.of(2025, 7, 11);

        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(200L);
        when(user.getActive()).thenReturn(true);

        var userDepartment = mock(Department.class);
        var shiftDepartment = mock(Department.class);

        when(user.getDepartment()).thenReturn(userDepartment);
        when(userDepartment.getId()).thenReturn(1L);
        when(shift1.getDepartment()).thenReturn(shiftDepartment);
        when(shiftDepartment.getId()).thenReturn(2L);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1));

        when(assignment1.getShift()).thenReturn(shift1);
        when(shift1.getStartDateTime()).thenReturn(NOW.plusDays(1));
        when(shift1.getDate()).thenReturn(shiftDate);

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, shiftDate, shiftDate
        )).thenReturn(Optional.of(contract));

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1).cancel();
        verify(shiftAssignmentRepository).saveAll(List.of(assignment1));
        verify(shiftStatusManager).recalculateStatus(shift1);
    }

    @Test
    void givenFutureAssignmentAndNoActiveContract_whenRevalidateFutureAssignmentsForUser_thenCancelsAssignmentAndRecalculatesShift() {
        LocalDate shiftDate = LocalDate.of(2025, 7, 12);

        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(200L);
        when(user.getActive()).thenReturn(true);

        var userDepartment = mock(Department.class);
        var shiftDepartment = mock(Department.class);

        when(user.getDepartment()).thenReturn(userDepartment);
        when(userDepartment.getId()).thenReturn(1L);
        when(shift1.getDepartment()).thenReturn(shiftDepartment);
        when(shiftDepartment.getId()).thenReturn(1L);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1));

        when(assignment1.getShift()).thenReturn(shift1);
        when(shift1.getStartDateTime()).thenReturn(NOW.plusDays(1));
        when(shift1.getDate()).thenReturn(shiftDate);

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, shiftDate, shiftDate
        )).thenReturn(Optional.empty());

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1).cancel();
        verify(shiftAssignmentRepository).saveAll(List.of(assignment1));
        verify(shiftStatusManager).recalculateStatus(shift1);
    }

    @Test
    void givenNoAssignmentsCancelled_whenRevalidateFutureAssignmentsForUser_thenDoesNotSaveOrRecalculate() {
        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1));
        when(assignment1.getShift()).thenReturn(shift1);
        when(shift1.getStartDateTime()).thenReturn(NOW.minusHours(1));

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1, never()).cancel();
        verify(shiftAssignmentRepository, never()).saveAll(anyList());
        verifyNoInteractions(contractRepository, shiftStatusManager);
    }

    @Test
    void givenMultipleCancelledAssignmentsFromSameShift_whenRevalidateFutureAssignmentsForUser_thenRecalculatesThatShiftOnce() {
        LocalDate shiftDate = LocalDate.of(2025, 7, 13);

        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(200L);
        when(user.getActive()).thenReturn(false);
        when(user.getDepartment()).thenReturn(null);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1, assignment2));

        when(assignment1.getShift()).thenReturn(shift1);
        when(assignment2.getShift()).thenReturn(shift1);

        when(shift1.getStartDateTime()).thenReturn(NOW.plusDays(1));
        when(shift1.getDate()).thenReturn(shiftDate);

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, shiftDate, shiftDate
        )).thenReturn(Optional.of(contract));

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1).cancel();
        verify(assignment2).cancel();
        verify(shiftAssignmentRepository).saveAll(List.of(assignment1, assignment2));
        verify(shiftStatusManager, times(1)).recalculateStatus(shift1);
    }

    @Test
    void givenCancelledAssignmentsFromDifferentShifts_whenRevalidateFutureAssignmentsForUser_thenRecalculatesEachAffectedShift() {
        LocalDate shiftDate1 = LocalDate.of(2025, 7, 14);
        LocalDate shiftDate2 = LocalDate.of(2025, 7, 15);

        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(200L);
        when(user.getActive()).thenReturn(false);
        when(user.getDepartment()).thenReturn(null);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1, assignment2));

        when(assignment1.getShift()).thenReturn(shift1);
        when(assignment2.getShift()).thenReturn(shift2);

        when(shift1.getStartDateTime()).thenReturn(NOW.plusDays(1));
        when(shift1.getDate()).thenReturn(shiftDate1);

        when(shift2.getStartDateTime()).thenReturn(NOW.plusDays(2));
        when(shift2.getDate()).thenReturn(shiftDate2);

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, shiftDate1, shiftDate1
        )).thenReturn(Optional.of(contract));
        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, shiftDate2, shiftDate2
        )).thenReturn(Optional.of(contract));

        service.revalidateFutureAssignmentsForUser(200L);

        verify(assignment1).cancel();
        verify(assignment2).cancel();
        verify(shiftAssignmentRepository).saveAll(List.of(assignment1, assignment2));
        verify(shiftStatusManager).recalculateStatus(shift1);
        verify(shiftStatusManager).recalculateStatus(shift2);
    }

    @Test
    void givenSaveTriggered_whenRevalidateFutureAssignmentsForUser_thenSavesEntireAssignmentsList() {
        LocalDate futureShiftDate = LocalDate.of(2025, 7, 16);

        when(userRepository.findById(200L)).thenReturn(Optional.of(user));
        when(user.getId()).thenReturn(200L);
        when(user.getActive()).thenReturn(false);
        when(user.getDepartment()).thenReturn(null);

        when(shiftAssignmentRepository.findByAssignedUserIdAndStatus(200L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment1, assignment2));

        when(assignment1.getShift()).thenReturn(shift1);
        when(assignment2.getShift()).thenReturn(shift2);

        when(shift1.getStartDateTime()).thenReturn(NOW.plusDays(1));
        when(shift1.getDate()).thenReturn(futureShiftDate);

        when(shift2.getStartDateTime()).thenReturn(NOW.minusDays(1));

        when(contractRepository.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                200L, ContractStatus.ACTIVE, futureShiftDate, futureShiftDate
        )).thenReturn(Optional.of(contract));

        service.revalidateFutureAssignmentsForUser(200L);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<ShiftAssignment>> captor = ArgumentCaptor.forClass(List.class);

        verify(shiftAssignmentRepository).saveAll(captor.capture());
        assertEquals(List.of(assignment1, assignment2), captor.getValue());
        verify(shiftStatusManager).recalculateStatus(shift1);
        verify(shiftStatusManager, never()).recalculateStatus(shift2);
    }
}