package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentService;
import com.example.shiftplanningtool.shift.dto.CreateShiftRequest;
import com.example.shiftplanningtool.shift.dto.ShiftFilterRequest;
import com.example.shiftplanningtool.shift.dto.ShiftResponse;
import com.example.shiftplanningtool.shift.dto.UpdateShiftRequest;
import com.example.shiftplanningtool.shift.type.ShiftType;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShiftServiceTest {

    @Mock
    private ShiftRepository shiftRepository;
    @Mock
    private DepartmentRepository departmentRepository;
    @Mock
    private ShiftTypeRepository shiftTypeRepository;
    @Mock
    private ShiftMapper shiftMapper;
    @Mock
    private ShiftPolicyService shiftPolicyService;
    @Mock
    private ShiftStatusManager shiftStatusManager;
    @Mock
    private ShiftAssignmentService shiftAssignmentService;
    @Mock
    private AuthorizationService authorizationService;
    @Mock
    private ShiftAccessPolicy shiftAccessPolicy;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    @Mock
    private Department department;
    @Mock
    private Department otherDepartment;
    @Mock
    private ShiftType shiftType;
    @Mock
    private Shift existingShift;
    @Mock
    private Shift savedShift;
    @Mock
    private CreateShiftRequest createRequest;
    @Mock
    private UpdateShiftRequest updateRequest;
    @Mock
    private ShiftResponse shiftResponse;
    @Mock
    private ShiftFilterRequest filterRequest;

    private ShiftService service;

    @BeforeEach
    void setUp() {
        service = new ShiftService(
                shiftRepository,
                departmentRepository,
                shiftTypeRepository,
                shiftMapper,
                shiftPolicyService,
                shiftStatusManager,
                shiftAssignmentService,
                shiftAccessPolicy,
                authorizationService,
                eventPublisher
        );
    }

    @Test
    void givenDepartmentNotFound_whenCreateShift_thenThrows() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(departmentRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.createShift(createRequest));

        verify(departmentRepository).findById(10L);
        verifyNoInteractions(shiftTypeRepository, shiftRepository, shiftMapper, shiftPolicyService, shiftAssignmentService);
    }

    @Test
    void givenShiftTypeBelongsToAnotherDepartment_whenCreateShift_thenThrowsValidationError() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getShiftTypeId()).thenReturn(20L);

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(shiftTypeRepository.findById(20L)).thenReturn(Optional.of(shiftType));

        when(department.getId()).thenReturn(10L);
        when(shiftType.getDepartment()).thenReturn(otherDepartment);
        when(otherDepartment.getId()).thenReturn(99L);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.createShift(createRequest)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verifyNoInteractions(shiftRepository, shiftMapper);
    }

    @Test
    void givenInactiveShiftType_whenCreateShift_thenThrowsValidationError() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getShiftTypeId()).thenReturn(20L);

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(shiftTypeRepository.findById(20L)).thenReturn(Optional.of(shiftType));

        when(department.getId()).thenReturn(10L);
        when(shiftType.getDepartment()).thenReturn(department);
        when(shiftType.getActive()).thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.createShift(createRequest)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verifyNoInteractions(shiftRepository, shiftMapper);
    }

    @Test
    void givenInvalidRequiredWorkers_whenCreateShift_thenThrowsValidationError() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getShiftTypeId()).thenReturn(20L);
        when(createRequest.getRequiredWorkers()).thenReturn(0);

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(shiftTypeRepository.findById(20L)).thenReturn(Optional.of(shiftType));

        when(department.getId()).thenReturn(10L);
        when(shiftType.getDepartment()).thenReturn(department);
        when(shiftType.getActive()).thenReturn(true);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.createShift(createRequest)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verifyNoInteractions(shiftRepository, shiftMapper);
    }

    @Test
    void givenDuplicateShift_whenCreateShift_thenThrowsDuplicateEntity() {
        LocalDate date = LocalDate.of(2025, 7, 8);

        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getShiftTypeId()).thenReturn(20L);
        when(createRequest.getRequiredWorkers()).thenReturn(3);
        when(createRequest.getDate()).thenReturn(date);

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(shiftTypeRepository.findById(20L)).thenReturn(Optional.of(shiftType));

        when(department.getId()).thenReturn(10L);
        when(shiftType.getDepartment()).thenReturn(department);
        when(shiftType.getId()).thenReturn(20L);
        when(shiftType.getActive()).thenReturn(true);

        when(shiftRepository.existsByDepartmentIdAndDateAndShiftTypeId(10L, date, 20L))
                .thenReturn(true);

        assertThrows(ApplicationException.class, () -> service.createShift(createRequest));

        verify(shiftRepository).existsByDepartmentIdAndDateAndShiftTypeId(10L, date, 20L);
        verify(shiftRepository, never()).save(any());
    }

    @Test
    void givenValidRequestWithBlankNote_whenCreateShift_thenNormalizesNoteToNullAndSaves() {
        LocalDate date = LocalDate.of(2025, 7, 8);

        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getShiftTypeId()).thenReturn(20L);
        when(createRequest.getRequiredWorkers()).thenReturn(3);
        when(createRequest.getDate()).thenReturn(date);
        when(createRequest.getNote()).thenReturn("   ");

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(shiftTypeRepository.findById(20L)).thenReturn(Optional.of(shiftType));

        when(department.getId()).thenReturn(10L);
        when(shiftType.getDepartment()).thenReturn(department);
        when(shiftType.getId()).thenReturn(20L);
        when(shiftType.getActive()).thenReturn(true);

        when(shiftRepository.existsByDepartmentIdAndDateAndShiftTypeId(10L, date, 20L))
                .thenReturn(false);

        when(shiftRepository.save(any(Shift.class))).thenReturn(savedShift);
        when(shiftMapper.toResponse(savedShift)).thenReturn(shiftResponse);

        ShiftResponse result = service.createShift(createRequest);

        assertSame(shiftResponse, result);

        ArgumentCaptor<Shift> captor = ArgumentCaptor.forClass(Shift.class);
        verify(shiftRepository).save(captor.capture());
        assertNull(captor.getValue().getNote());

        verify(shiftMapper).toResponse(savedShift);
    }

    @Test
    void givenShiftNotFound_whenUpdateShift_thenThrows() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.updateShift(100L, updateRequest));

        verify(shiftRepository).findById(100L);
        verifyNoInteractions(shiftPolicyService, shiftTypeRepository, shiftMapper, shiftAssignmentService);
    }

    @Test
    void givenExistingShift_whenUpdateShift_thenPolicyIsCalled() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.of(existingShift));

        when(updateRequest.getShiftTypeId()).thenReturn(null);
        when(updateRequest.getDate()).thenReturn(null);
        when(updateRequest.getRequiredWorkers()).thenReturn(null);
        when(updateRequest.getNote()).thenReturn(null);

        when(existingShift.getShiftType()).thenReturn(shiftType);
        when(existingShift.getDate()).thenReturn(LocalDate.of(2025, 7, 8));
        when(existingShift.getRequiredWorkers()).thenReturn(3);

        when(shiftRepository.save(existingShift)).thenReturn(existingShift);
        when(shiftMapper.toResponse(existingShift)).thenReturn(shiftResponse);

        ShiftResponse result = service.updateShift(100L, updateRequest);

        assertSame(shiftResponse, result);
        verify(shiftPolicyService).validateCanUpdate(existingShift, updateRequest);
    }

    @Test
    void givenUniqueKeyChangesAndDuplicateExists_whenUpdateShift_thenThrowsDuplicateEntity() {
        LocalDate existingDate = LocalDate.of(2025, 7, 8);
        LocalDate newDate = LocalDate.of(2025, 7, 9);

        when(shiftRepository.findById(100L)).thenReturn(Optional.of(existingShift));
        when(existingShift.getShiftType()).thenReturn(shiftType);
        when(existingShift.getDepartment()).thenReturn(department);
        when(existingShift.getDate()).thenReturn(existingDate);
        when(existingShift.getRequiredWorkers()).thenReturn(3);

        when(shiftType.getId()).thenReturn(20L);
        when(department.getId()).thenReturn(10L);

        when(updateRequest.getShiftTypeId()).thenReturn(null);
        when(updateRequest.getDate()).thenReturn(newDate);
        when(updateRequest.getRequiredWorkers()).thenReturn(null);

        when(shiftRepository.existsByDepartmentIdAndDateAndShiftTypeId(10L, newDate, 20L))
                .thenReturn(true);

        assertThrows(ApplicationException.class, () -> service.updateShift(100L, updateRequest));

        verify(shiftPolicyService).validateCanUpdate(existingShift, updateRequest);
        verify(shiftRepository).existsByDepartmentIdAndDateAndShiftTypeId(10L, newDate, 20L);
        verify(shiftRepository, never()).save(any());
    }

    @Test
    void givenUniqueKeyDoesNotChange_whenUpdateShift_thenDoesNotCheckDuplicate() {
        LocalDate existingDate = LocalDate.of(2025, 7, 8);

        when(shiftRepository.findById(100L)).thenReturn(Optional.of(existingShift));
        when(existingShift.getShiftType()).thenReturn(shiftType);
        when(existingShift.getDate()).thenReturn(existingDate);
        when(existingShift.getRequiredWorkers()).thenReturn(3);

        when(shiftType.getId()).thenReturn(20L);

        when(updateRequest.getShiftTypeId()).thenReturn(null);
        when(updateRequest.getDate()).thenReturn(null);
        when(updateRequest.getRequiredWorkers()).thenReturn(null);
        when(updateRequest.getNote()).thenReturn(null);

        when(shiftRepository.save(existingShift)).thenReturn(existingShift);
        when(shiftMapper.toResponse(existingShift)).thenReturn(shiftResponse);

        ShiftResponse result = service.updateShift(100L, updateRequest);

        assertSame(shiftResponse, result);
        verify(shiftRepository, never()).existsByDepartmentIdAndDateAndShiftTypeId(anyLong(), any(), anyLong());
    }

    @Test
    void givenFieldsProvided_whenUpdateShift_thenAppliesChangesAndNormalizesNote() {
        LocalDate existingDate = LocalDate.of(2025, 7, 8);
        LocalDate newDate = LocalDate.of(2025, 7, 9);

        when(shiftRepository.findById(100L)).thenReturn(Optional.of(existingShift));

        when(existingShift.getShiftType()).thenReturn(shiftType);
        when(existingShift.getDate()).thenReturn(existingDate);
        when(existingShift.getDepartment()).thenReturn(department);
        when(department.getId()).thenReturn(10L);

        when(shiftType.getId()).thenReturn(20L);

        when(updateRequest.getShiftTypeId()).thenReturn(null);
        when(updateRequest.getDate()).thenReturn(newDate);
        when(updateRequest.getRequiredWorkers()).thenReturn(5);
        when(updateRequest.getNote()).thenReturn("   updated note   ");

        when(shiftRepository.existsByDepartmentIdAndDateAndShiftTypeId(anyLong(), any(), anyLong()))
                .thenReturn(false);
        when(shiftRepository.save(existingShift)).thenReturn(existingShift);
        when(shiftMapper.toResponse(existingShift)).thenReturn(shiftResponse);


        ShiftResponse result = service.updateShift(100L, updateRequest);

        assertSame(shiftResponse, result);
        verify(existingShift).changeDate(newDate);
        verify(existingShift).changeRequiredWorkers(5);
        verify(shiftStatusManager).recalculateStatus(existingShift);
        verify(existingShift).changeNote("updated note");
    }

    @Test
    void givenExistingShift_whenPublishShift_thenValidatesPublishesSavesAndMaps() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.of(existingShift));
        when(shiftRepository.save(existingShift)).thenReturn(existingShift);
        when(shiftMapper.toResponse(existingShift)).thenReturn(shiftResponse);

        ShiftResponse result = service.publishShift(100L);

        assertSame(shiftResponse, result);

        InOrder inOrder = inOrder(shiftPolicyService, existingShift, shiftRepository, shiftMapper);
        inOrder.verify(shiftPolicyService).validateCanPublish(existingShift);
        inOrder.verify(existingShift).publish();
        inOrder.verify(shiftRepository).save(existingShift);
        inOrder.verify(shiftMapper).toResponse(existingShift);
    }

    @Test
    void givenExistingShift_whenCancelShift_thenCancelsAssignmentsThenCancelsShiftThenSavesAndMaps() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.of(existingShift));
        when(shiftRepository.save(existingShift)).thenReturn(existingShift);
        when(shiftMapper.toResponse(existingShift)).thenReturn(shiftResponse);

        ShiftResponse result = service.cancelShift(100L);

        assertSame(shiftResponse, result);

        InOrder inOrder = inOrder(shiftPolicyService, shiftAssignmentService, existingShift, shiftRepository, shiftMapper);
        inOrder.verify(shiftPolicyService).validateCanCancel(existingShift);
        inOrder.verify(shiftAssignmentService).cancelAllActiveAssignmentsForShift(100L);
        inOrder.verify(existingShift).cancel();
        inOrder.verify(shiftRepository).save(existingShift);
        inOrder.verify(shiftMapper).toResponse(existingShift);
    }

    @Test
    void givenTooLargePageSize_whenGetShifts_thenThrowsValidationError() {
        PageRequest pageable = PageRequest.of(0, 101);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.getShifts(filterRequest, pageable)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verifyNoInteractions(shiftRepository, shiftMapper);
    }

    @SuppressWarnings("unchecked")
    @Test
    void givenValidPageable_whenGetShifts_thenReturnsMappedPageResponse() {
        PageRequest pageable = PageRequest.of(0, 20);
        Page<Shift> shiftsPage = new PageImpl<>(List.of(existingShift), pageable, 1);

        when(shiftAccessPolicy.applyViewScope(any(), eq(filterRequest))).thenReturn(filterRequest);
        when(shiftRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(shiftsPage);
        when(shiftMapper.toResponse(existingShift)).thenReturn(shiftResponse);

        PageResponse<ShiftResponse> result = service.getShifts(filterRequest, pageable);

        assertNotNull(result);
        verify(shiftRepository).findAll(any(Specification.class), eq(pageable));
        verify(shiftMapper).toResponse(existingShift);
    }

    @Test
    void givenExistingShift_whenDeleteShift_thenValidatesAndDeletes() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.of(existingShift));

        service.deleteShift(100L);

        verify(shiftPolicyService).validateCanDelete(existingShift);
        verify(shiftRepository).delete(existingShift);
    }
}
