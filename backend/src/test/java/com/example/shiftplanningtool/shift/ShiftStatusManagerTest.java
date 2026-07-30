package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShiftStatusManagerTest {

    @Mock
    private ShiftAssignmentRepository shiftAssignmentRepository;

    private ShiftStatusManager shiftStatusManager;

    @BeforeEach
    void setUp() {
        shiftStatusManager = new ShiftStatusManager(shiftAssignmentRepository);
    }

    @Test
    void givenDraftShift_whenRecalculateStatus_thenDoesNothing() {
        Shift shift = mock(Shift.class);
        when(shift.getStatus()).thenReturn(ShiftStatus.DRAFT);

        shiftStatusManager.recalculateStatus(shift);

        verifyNoInteractions(shiftAssignmentRepository);
        verify(shift, never()).markFilled();
        verify(shift, never()).reopen();
    }

    @Test
    void givenCancelledShift_whenRecalculateStatus_thenDoesNothing() {
        Shift shift = mock(Shift.class);
        when(shift.getStatus()).thenReturn(ShiftStatus.CANCELLED);

        shiftStatusManager.recalculateStatus(shift);

        verifyNoInteractions(shiftAssignmentRepository);
        verify(shift, never()).markFilled();
        verify(shift, never()).reopen();
    }

    @Test
    void givenOpenShiftAndAssignedCountLessThanRequired_whenRecalculateStatus_thenReopensShift() {
        Shift shift = mock(Shift.class);
        when(shift.getStatus()).thenReturn(ShiftStatus.OPEN);
        when(shift.getId()).thenReturn(10L);
        when(shift.getRequiredWorkers()).thenReturn(3);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(10L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(2L);

        shiftStatusManager.recalculateStatus(shift);

        verify(shiftAssignmentRepository).countByShiftIdAndStatus(10L, ShiftAssignmentStatus.ASSIGNED);
        verify(shift).reopen();
        verify(shift, never()).markFilled();
    }

    @Test
    void givenOpenShiftAndAssignedCountEqualsRequired_whenRecalculateStatus_thenMarksFilled() {
        Shift shift = mock(Shift.class);
        when(shift.getStatus()).thenReturn(ShiftStatus.OPEN);
        when(shift.getId()).thenReturn(11L);
        when(shift.getRequiredWorkers()).thenReturn(2);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(11L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(2L);

        shiftStatusManager.recalculateStatus(shift);

        verify(shiftAssignmentRepository).countByShiftIdAndStatus(11L, ShiftAssignmentStatus.ASSIGNED);
        verify(shift).markFilled();
        verify(shift, never()).reopen();
    }

    @Test
    void givenOpenShiftAndAssignedCountGreaterThanRequired_whenRecalculateStatus_thenMarksFilled() {
        Shift shift = mock(Shift.class);
        when(shift.getStatus()).thenReturn(ShiftStatus.OPEN);
        when(shift.getId()).thenReturn(12L);
        when(shift.getRequiredWorkers()).thenReturn(2);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(12L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(3L);

        shiftStatusManager.recalculateStatus(shift);

        verify(shiftAssignmentRepository).countByShiftIdAndStatus(12L, ShiftAssignmentStatus.ASSIGNED);
        verify(shift).markFilled();
        verify(shift, never()).reopen();
    }

    @Test
    void givenFilledShiftAndAssignedCountLessThanRequired_whenRecalculateStatus_thenReopensShift() {
        Shift shift = mock(Shift.class);
        when(shift.getStatus()).thenReturn(ShiftStatus.FILLED);
        when(shift.getId()).thenReturn(13L);
        when(shift.getRequiredWorkers()).thenReturn(4);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(13L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(3L);

        shiftStatusManager.recalculateStatus(shift);

        verify(shiftAssignmentRepository).countByShiftIdAndStatus(13L, ShiftAssignmentStatus.ASSIGNED);
        verify(shift).reopen();
        verify(shift, never()).markFilled();
    }

    @Test
    void givenFilledShiftAndAssignedCountEqualsRequired_whenRecalculateStatus_thenKeepsShiftFilled() {
        Shift shift = mock(Shift.class);
        when(shift.getStatus()).thenReturn(ShiftStatus.FILLED);
        when(shift.getId()).thenReturn(14L);
        when(shift.getRequiredWorkers()).thenReturn(4);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(14L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(4L);

        shiftStatusManager.recalculateStatus(shift);

        verify(shiftAssignmentRepository).countByShiftIdAndStatus(14L, ShiftAssignmentStatus.ASSIGNED);
        verify(shift).markFilled();
        verify(shift, never()).reopen();
    }
}