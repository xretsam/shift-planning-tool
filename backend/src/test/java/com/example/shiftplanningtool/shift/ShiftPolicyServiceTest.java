package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import com.example.shiftplanningtool.shift.dto.UpdateShiftRequest;
import com.example.shiftplanningtool.shift.type.ShiftType;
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

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShiftPolicyServiceTest {

    private static final Instant FIXED_INSTANT = Instant.parse("2025-06-15T10:00:00Z");
    private static final Clock FIXED_CLOCK = Clock.fixed(FIXED_INSTANT, ZoneOffset.UTC);
    private static final LocalDateTime NOW = LocalDateTime.ofInstant(FIXED_INSTANT, ZoneOffset.UTC);

    @Mock
    private ShiftAssignmentRepository shiftAssignmentRepository;

    @Mock
    private Shift shift;

    @Mock
    private ShiftType shiftType;

    @Mock
    private UpdateShiftRequest request;

    private ShiftPolicyService shiftPolicyService;

    @BeforeEach
    void setUp() {
        shiftPolicyService = new ShiftPolicyService(shiftAssignmentRepository, FIXED_CLOCK);
    }

    @Test
    void givenCancelledShift_whenValidateCanUpdate_thenThrows() {
        when(shift.isCancelled()).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanUpdate(shift, request)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
        verifyNoInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenStartedShift_whenValidateCanUpdate_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanUpdate(shift, request)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ALREADY_STARTED);
        verifyNoInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenShiftTypeChangedForNonDraftShift_whenValidateCanUpdate_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.getId()).thenReturn(100L);
        when(shift.getShiftType()).thenReturn(shiftType);
        when(shiftType.getId()).thenReturn(10L);

        when(request.getShiftTypeId()).thenReturn(99L);

        when(shift.isDraft()).thenReturn(false);
        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(0L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanUpdate(shift, request)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
        verify(shiftAssignmentRepository).countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED);
        verify(shiftAssignmentRepository).existsByShiftId(100L);
    }

    @Test
    void givenShiftTypeChangedAndAssignmentsExist_whenValidateCanUpdate_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.getId()).thenReturn(100L);
        when(shift.getShiftType()).thenReturn(shiftType);
        when(shiftType.getId()).thenReturn(10L);

        when(request.getShiftTypeId()).thenReturn(99L);

        when(shift.isDraft()).thenReturn(true);
        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(0L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanUpdate(shift, request)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
    }

    @Test
    void givenDateChangedAndAssignmentsExist_whenValidateCanUpdate_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.getId()).thenReturn(100L);
        when(shift.getDate()).thenReturn(LocalDate.of(2025, 6, 20));

        when(request.getShiftTypeId()).thenReturn(null);
        when(request.getDate()).thenReturn(LocalDate.of(2025, 6, 21));

        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(0L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanUpdate(shift, request)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
    }

    @Test
    void givenRequiredWorkersLowerThanActiveAssignments_whenValidateCanUpdate_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.getId()).thenReturn(100L);

        when(request.getShiftTypeId()).thenReturn(null);
        when(request.getDate()).thenReturn(null);
        when(request.getRequiredWorkers()).thenReturn(1);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(2L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanUpdate(shift, request)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
    }

    @Test
    void givenRequiredWorkersEqualsActiveAssignments_whenValidateCanUpdate_thenAllowed() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.getId()).thenReturn(100L);

        when(request.getShiftTypeId()).thenReturn(null);
        when(request.getDate()).thenReturn(null);
        when(request.getRequiredWorkers()).thenReturn(2);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(2L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(false);

        assertDoesNotThrow(() -> shiftPolicyService.validateCanUpdate(shift, request));
    }

    @Test
    void givenDraftShiftWithoutAssignmentsAndChangedShiftType_whenValidateCanUpdate_thenAllowed() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.getId()).thenReturn(100L);
        when(shift.getShiftType()).thenReturn(shiftType);
        when(shiftType.getId()).thenReturn(10L);
        when(shift.isDraft()).thenReturn(true);

        when(request.getShiftTypeId()).thenReturn(99L);
        when(request.getDate()).thenReturn(null);
        when(request.getRequiredWorkers()).thenReturn(null);

        when(shiftAssignmentRepository.countByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(0L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(false);

        assertDoesNotThrow(() -> shiftPolicyService.validateCanUpdate(shift, request));
    }

    @Test
    void givenCancelledShift_whenValidateCanPublish_thenThrows() {
        when(shift.isCancelled()).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanPublish(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
    }

    @Test
    void givenStartedShift_whenValidateCanPublish_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanPublish(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ALREADY_STARTED);
    }

    @Test
    void givenNonDraftShift_whenValidateCanPublish_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.isDraft()).thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanPublish(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
    }

    @Test
    void givenFutureDraftShift_whenValidateCanPublish_thenAllowed() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.isDraft()).thenReturn(true);

        assertDoesNotThrow(() -> shiftPolicyService.validateCanPublish(shift));
    }

    @Test
    void givenAlreadyCancelledShift_whenValidateCanCancel_thenThrows() {
        when(shift.isCancelled()).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanCancel(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_ALREADY_CANCELLED);
    }

    @Test
    void givenStartedShift_whenValidateCanCancel_thenThrows() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanCancel(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
    }

    @Test
    void givenFutureNotCancelledShift_whenValidateCanCancel_thenAllowed() {
        when(shift.isCancelled()).thenReturn(false);
        when(shift.hasStarted(NOW)).thenReturn(false);

        assertDoesNotThrow(() -> shiftPolicyService.validateCanCancel(shift));
    }

    @Test
    void givenStartedShift_whenValidateCanDelete_thenThrows() {
        when(shift.hasStarted(NOW)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanDelete(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
        verifyNoInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenNonDraftShift_whenValidateCanDelete_thenThrows() {
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.isDraft()).thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanDelete(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
        verifyNoInteractions(shiftAssignmentRepository);
    }

    @Test
    void givenDraftShiftWithAssignments_whenValidateCanDelete_thenThrows() {
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.isDraft()).thenReturn(true);
        when(shift.getId()).thenReturn(100L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> shiftPolicyService.validateCanDelete(shift)
        );

        assertErrorCode(ex, ErrorCode.SHIFT_MODIFICATION_NOT_ALLOWED);
        verify(shiftAssignmentRepository).existsByShiftId(100L);
    }

    @Test
    void givenFutureDraftShiftWithoutAssignments_whenValidateCanDelete_thenAllowed() {
        when(shift.hasStarted(NOW)).thenReturn(false);
        when(shift.isDraft()).thenReturn(true);
        when(shift.getId()).thenReturn(100L);
        when(shiftAssignmentRepository.existsByShiftId(100L)).thenReturn(false);

        assertDoesNotThrow(() -> shiftPolicyService.validateCanDelete(shift));
        verify(shiftAssignmentRepository).existsByShiftId(100L);
    }

    private void assertErrorCode(ApplicationException ex, ErrorCode expected) {
        assertEquals(expected, ex.getErrorCode());
    }
}