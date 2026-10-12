package com.example.shiftplanningtool.shift.type;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.type.dto.CreateShiftTypeRequest;
import com.example.shiftplanningtool.shift.type.dto.ShiftTypeFilterRequest;
import com.example.shiftplanningtool.shift.type.dto.ShiftTypeResponse;
import com.example.shiftplanningtool.shift.type.dto.UpdateShiftTypeRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShiftTypeServiceTest {

    @Mock
    private ShiftTypeRepository shiftTypeRepository;
    @Mock
    private ShiftRepository shiftRepository;
    @Mock
    private DepartmentRepository departmentRepository;
    @Mock
    private ShiftTypeMapper shiftTypeMapper;
    @Mock
    private AuthorizationService authorizationService;
    @Mock
    private ShiftTypeAccessPolicy shiftTypeAccessPolicy;

    @Mock
    private Department department;
    @Mock
    private ShiftType existingShiftType;
    @Mock
    private ShiftType savedShiftType;
    @Mock
    private CreateShiftTypeRequest createRequest;
    @Mock
    private UpdateShiftTypeRequest updateRequest;
    @Mock
    private ShiftTypeResponse shiftTypeResponse;
    @Mock
    private ShiftTypeFilterRequest filterRequest;

    private ShiftTypeService service;

    @BeforeEach
    void setUp() {
        service = new ShiftTypeService(
                shiftTypeRepository,
                shiftRepository,
                departmentRepository,
                shiftTypeMapper,
                authorizationService,
                shiftTypeAccessPolicy
        );
    }

    @Test
    void givenDepartmentNotFound_whenCreateShiftType_thenThrows() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(departmentRepository.findById(10L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.createShiftType(createRequest));

        verify(departmentRepository).findById(10L);
        verifyNoInteractions(shiftTypeRepository, shiftTypeMapper);
    }

    @Test
    void givenNormalizedNameAlreadyExists_whenCreateShiftType_thenThrowsDuplicateEntity() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getName()).thenReturn("  Morning Shift  ");

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(department.getId()).thenReturn(10L);
        when(shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(10L, "Morning Shift"))
                .thenReturn(true);

        assertThrows(ApplicationException.class, () -> service.createShiftType(createRequest));

        verify(shiftTypeRepository).existsByDepartmentIdAndNameIgnoreCase(10L, "Morning Shift");
        verify(shiftTypeRepository, never()).save(any(ShiftType.class));
    }

    @Test
    void givenDurationLessThanOne_whenCreateShiftType_thenThrowsValidationError() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getName()).thenReturn("Morning");
        when(createRequest.getDurationMinutes()).thenReturn(0);

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(department.getId()).thenReturn(10L);
        when(shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(10L, "Morning"))
                .thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.createShiftType(createRequest)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verify(shiftTypeRepository, never()).save(any(ShiftType.class));
    }

    @Test
    void givenDurationGreaterThan1440_whenCreateShiftType_thenThrowsValidationError() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getName()).thenReturn("Morning");
        when(createRequest.getDurationMinutes()).thenReturn(1441);

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(department.getId()).thenReturn(10L);
        when(shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(10L, "Morning"))
                .thenReturn(false);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.createShiftType(createRequest)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verify(shiftTypeRepository, never()).save(any(ShiftType.class));
    }

    @Test
    void givenValidRequestWithNullActiveAndBlankTexts_whenCreateShiftType_thenNormalizesAndDefaultsActiveTrue() {
        when(createRequest.getDepartmentId()).thenReturn(10L);
        when(createRequest.getName()).thenReturn("  Morning Shift  ");
        when(createRequest.getDescription()).thenReturn("   ");
        when(createRequest.getColorCode()).thenReturn("   ");
        when(createRequest.getStartTime()).thenReturn(LocalTime.of(8, 0));
        when(createRequest.getDurationMinutes()).thenReturn(480);
        when(createRequest.getActive()).thenReturn(null);

        when(departmentRepository.findById(10L)).thenReturn(Optional.of(department));
        when(department.getId()).thenReturn(10L);
        when(shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(10L, "Morning Shift"))
                .thenReturn(false);

        when(shiftTypeRepository.save(any(ShiftType.class))).thenReturn(savedShiftType);
        when(shiftTypeMapper.toResponse(savedShiftType)).thenReturn(shiftTypeResponse);

        ShiftTypeResponse result = service.createShiftType(createRequest);

        assertSame(shiftTypeResponse, result);

        ArgumentCaptor<ShiftType> captor = ArgumentCaptor.forClass(ShiftType.class);
        verify(shiftTypeRepository).save(captor.capture());

        ShiftType created = captor.getValue();
        assertEquals("Morning Shift", created.getName());
        assertNull(created.getDescription());
        assertNull(created.getColorCode());
        assertTrue(Boolean.TRUE.equals(created.getActive()));

        verify(shiftTypeMapper).toResponse(savedShiftType);
    }

    @Test
    void givenShiftTypeNotFound_whenUpdateShiftType_thenThrows() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.updateShiftType(100L, updateRequest));

        verify(shiftTypeRepository).findById(100L);
        verifyNoInteractions(departmentRepository, shiftTypeMapper);
    }

    @Test
    void givenChangedNormalizedNameDuplicatesExisting_whenUpdateShiftType_thenThrowsDuplicateEntity() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(existingShiftType.getDepartment()).thenReturn(department);
        when(existingShiftType.getName()).thenReturn("Morning");
        when(department.getId()).thenReturn(10L);

        when(updateRequest.getName()).thenReturn("  Evening  ");

        when(shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(10L, "Evening"))
                .thenReturn(true);

        assertThrows(ApplicationException.class, () -> service.updateShiftType(100L, updateRequest));

        verify(shiftTypeRepository).existsByDepartmentIdAndNameIgnoreCase(10L, "Evening");
        verify(shiftTypeRepository, never()).save(any(ShiftType.class));
    }

    @Test
    void givenInvalidDuration_whenUpdateShiftType_thenThrowsValidationError() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(existingShiftType.getDepartment()).thenReturn(department);
        when(existingShiftType.getName()).thenReturn("Morning");

        when(updateRequest.getName()).thenReturn(null);
        when(updateRequest.getDescription()).thenReturn(null);
        when(updateRequest.getColorCode()).thenReturn(null);
        when(updateRequest.getStartTime()).thenReturn(null);
        when(updateRequest.getDurationMinutes()).thenReturn(0);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.updateShiftType(100L, updateRequest)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verify(shiftTypeRepository, never()).save(any(ShiftType.class));
    }

    @Test
    void givenUnchangedName_whenUpdateShiftType_thenSkipsDuplicateCheck() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(existingShiftType.getDepartment()).thenReturn(department);
        when(existingShiftType.getName()).thenReturn("Morning");

        when(updateRequest.getName()).thenReturn(null);
        when(updateRequest.getDescription()).thenReturn(null);
        when(updateRequest.getColorCode()).thenReturn(null);
        when(updateRequest.getStartTime()).thenReturn(null);
        when(updateRequest.getDurationMinutes()).thenReturn(null);
        when(updateRequest.getActive()).thenReturn(null);

        when(shiftTypeRepository.save(existingShiftType)).thenReturn(existingShiftType);
        when(shiftTypeMapper.toResponse(existingShiftType)).thenReturn(shiftTypeResponse);

        ShiftTypeResponse result = service.updateShiftType(100L, updateRequest);

        assertSame(shiftTypeResponse, result);
        verify(shiftTypeRepository, never()).existsByDepartmentIdAndNameIgnoreCase(anyLong(), anyString());
    }

    @Test
    void givenFieldsProvided_whenUpdateShiftType_thenAppliesPartialUpdateAndNormalizesText() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(existingShiftType.getDepartment()).thenReturn(department);
        when(existingShiftType.getName()).thenReturn("Morning");

        when(updateRequest.getName()).thenReturn("  Evening Shift ");
        when(updateRequest.getDescription()).thenReturn("   ");
        when(updateRequest.getColorCode()).thenReturn("  #123456  ");
        when(updateRequest.getStartTime()).thenReturn(LocalTime.of(16, 0));
        when(updateRequest.getDurationMinutes()).thenReturn(600);
        when(updateRequest.getActive()).thenReturn(false);

        when(department.getId()).thenReturn(10L);
        when(shiftTypeRepository.existsByDepartmentIdAndNameIgnoreCase(10L, "Evening Shift"))
                .thenReturn(false);

        when(shiftTypeRepository.save(existingShiftType)).thenReturn(existingShiftType);
        when(shiftTypeMapper.toResponse(existingShiftType)).thenReturn(shiftTypeResponse);

        ShiftTypeResponse result = service.updateShiftType(100L, updateRequest);

        assertSame(shiftTypeResponse, result);

        verify(existingShiftType).setName("Evening Shift");
        verify(existingShiftType).setDescription(null);
        verify(existingShiftType).setColorCode("#123456");
        verify(existingShiftType).setStartTime(LocalTime.of(16, 0));
        verify(existingShiftType).setDurationMinutes(600);
        verify(existingShiftType).setActive(false);
    }

    @Test
    void givenShiftTypeExists_whenGetShiftTypeById_thenReturnsMappedResponse() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(shiftTypeMapper.toResponse(existingShiftType)).thenReturn(shiftTypeResponse);

        ShiftTypeResponse result = service.getShiftTypeById(100L);

        assertSame(shiftTypeResponse, result);
        verify(shiftTypeMapper).toResponse(existingShiftType);
    }

    @Test
    void givenTooLargePageSize_whenGetShiftTypes_thenThrowsValidationError() {
        PageRequest pageable = PageRequest.of(0, 101);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.getShiftTypes(filterRequest, pageable)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verifyNoInteractions(shiftTypeRepository, shiftTypeMapper);
    }

    @SuppressWarnings("unchecked")
    @Test
    void givenValidPageable_whenGetShiftTypes_thenReturnsMappedPageResponse() {
        PageRequest pageable = PageRequest.of(0, 20);
        Page<ShiftType> page = new PageImpl<>(List.of(existingShiftType), pageable, 1);

        when(shiftTypeRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(page);
        when(shiftTypeAccessPolicy.applyViewScope(null, filterRequest)).thenReturn(filterRequest);
        when(shiftTypeMapper.toResponse(existingShiftType)).thenReturn(shiftTypeResponse);

        PageResponse<ShiftTypeResponse> result = service.getShiftTypes(filterRequest, pageable);

        assertNotNull(result);
        verify(shiftTypeRepository).findAll(any(Specification.class), eq(pageable));
        verify(shiftTypeMapper).toResponse(existingShiftType);
    }

    @Test
    void givenExistingShiftType_whenActivateShiftType_thenSetsActiveTrueSavesAndMaps() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(shiftTypeRepository.save(existingShiftType)).thenReturn(existingShiftType);
        when(shiftTypeMapper.toResponse(existingShiftType)).thenReturn(shiftTypeResponse);

        ShiftTypeResponse result = service.activateShiftType(100L);

        assertSame(shiftTypeResponse, result);

        InOrder inOrder = inOrder(existingShiftType, shiftTypeRepository, shiftTypeMapper);
        inOrder.verify(existingShiftType).setActive(true);
        inOrder.verify(shiftTypeRepository).save(existingShiftType);
        inOrder.verify(shiftTypeMapper).toResponse(existingShiftType);
    }

    @Test
    void givenExistingShiftType_whenDeactivateShiftType_thenSetsActiveFalseSavesAndMaps() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(shiftTypeRepository.save(existingShiftType)).thenReturn(existingShiftType);
        when(shiftTypeMapper.toResponse(existingShiftType)).thenReturn(shiftTypeResponse);

        ShiftTypeResponse result = service.deactivateShiftType(100L);

        assertSame(shiftTypeResponse, result);

        InOrder inOrder = inOrder(existingShiftType, shiftTypeRepository, shiftTypeMapper);
        inOrder.verify(existingShiftType).setActive(false);
        inOrder.verify(shiftTypeRepository).save(existingShiftType);
        inOrder.verify(shiftTypeMapper).toResponse(existingShiftType);
    }

    @Test
    void givenExistingShiftType_whenDeleteShiftType_thenDeletesIt() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));

        service.deleteShiftType(100L);

        verify(shiftTypeRepository).delete(existingShiftType);
    }

    @Test
    void givenShiftTypeUsedByShift_whenDeleteShiftType_thenRejectsWithoutDeleting() {
        when(shiftTypeRepository.findById(100L)).thenReturn(Optional.of(existingShiftType));
        when(shiftRepository.existsByShiftTypeId(100L)).thenReturn(true);

        ApplicationException error = assertThrows(ApplicationException.class, () -> service.deleteShiftType(100L));

        assertEquals(ErrorCode.VALIDATION_ERROR, error.getErrorCode());
        assertTrue(error.getMessage().contains("Deactivate it instead"));
        verify(shiftTypeRepository, never()).delete(any(ShiftType.class));
    }
}
