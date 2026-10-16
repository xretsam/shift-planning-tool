package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCreatedEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentDeclinedEvent;
import com.example.shiftplanningtool.shift.assignment.event.ShiftAssignmentCancelledEvent;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.ShiftStatusManager;
import com.example.shiftplanningtool.shift.assignment.dto.CreateShiftAssignmentRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentFilterRequest;
import com.example.shiftplanningtool.shift.assignment.dto.ShiftAssignmentResponse;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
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

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShiftAssignmentServiceTest {

    @Mock
    private ShiftAssignmentRepository shiftAssignmentRepository;
    @Mock
    private ShiftAssignmentMapper shiftAssignmentMapper;
    @Mock
    private ShiftAssignmentPolicyService shiftAssignmentPolicyService;
    @Mock
    private ShiftAssignmentAccessPolicy shiftAssignmentAccessPolicy;
    @Mock
    private ShiftRepository shiftRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ShiftStatusManager shiftStatusManager;
    @Mock
    private AuthorizationService authorizationService;
    @Mock
    private ApplicationEventPublisher applicationEventPublisher;

    @Mock
    private Shift shift;
    @Mock
    private User assignedUser;
    @Mock
    private User assignedBy;
    @Mock
    private ShiftAssignment assignment;
    @Mock
    private CreateShiftAssignmentRequest createRequest;
    @Mock
    private ShiftAssignmentResponse assignmentResponse;
    @Mock
    private ShiftAssignmentFilterRequest filterRequest;

    private ShiftAssignmentService service;

    @BeforeEach
    void setUp() {
        service = new ShiftAssignmentService(
                shiftAssignmentRepository,
                shiftAssignmentMapper,
                shiftAssignmentPolicyService,
                shiftAssignmentAccessPolicy,
                shiftRepository,
                userRepository,
                shiftStatusManager,
                authorizationService,
                applicationEventPublisher
        );
    }

    @Test
    void givenShiftNotFound_whenCreateAssignment_thenThrows() {
        when(createRequest.getShiftId()).thenReturn(100L);
        when(shiftRepository.findById(100L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.createAssignment(createRequest));

        verify(shiftRepository).findById(100L);
        verifyNoInteractions(
                userRepository,
                shiftAssignmentPolicyService,
                shiftAssignmentRepository,
                shiftStatusManager,
                shiftAssignmentMapper
        );
        verify(authorizationService).requirePermission(Permission.SHIFT_ASSIGN);
        verifyNoMoreInteractions(authorizationService);
    }

    @Test
    void givenAssignedUserNotFound_whenCreateAssignment_thenThrows() {
        when(createRequest.getShiftId()).thenReturn(100L);
        when(createRequest.getAssignedUserId()).thenReturn(200L);

        when(shiftRepository.findById(100L)).thenReturn(Optional.of(shift));
        when(userRepository.findById(200L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.createAssignment(createRequest));

        verify(shiftRepository).findById(100L);
        verify(userRepository).findById(200L);
        verifyNoInteractions(
                shiftAssignmentPolicyService,
                shiftAssignmentRepository,
                shiftStatusManager,
                shiftAssignmentMapper
        );
        verify(authorizationService).requirePermission(Permission.SHIFT_ASSIGN);
        verifyNoMoreInteractions(authorizationService);
    }

    @Test
    void givenValidRequest_whenCreateAssignment_thenUsesCurrentUserValidatesSavesRecalculatesAndMaps() {
        when(createRequest.getShiftId()).thenReturn(100L);
        when(createRequest.getAssignedUserId()).thenReturn(200L);

        when(shiftRepository.findById(100L)).thenReturn(Optional.of(shift));
        when(userRepository.findById(200L)).thenReturn(Optional.of(assignedUser));
        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);

        stubAssignmentEventData();
        when(assignment.getAssignedBy()).thenReturn(assignedBy);
        when(assignedBy.getId()).thenReturn(500L);
        when(shiftAssignmentRepository.save(any(ShiftAssignment.class))).thenReturn(assignment);
        when(shiftAssignmentMapper.toResponse(assignment)).thenReturn(assignmentResponse);

        ShiftAssignmentResponse result = service.createAssignment(createRequest);

        assertSame(assignmentResponse, result);
        verify(shiftAssignmentAccessPolicy).ensureCanCreateAssignment(assignedBy, assignedUser, shift);
        verify(applicationEventPublisher).publishEvent(new ShiftAssignmentCreatedEvent(300L, 100L, 200L, 500L));

        verify(shiftAssignmentPolicyService).validateCanAssign(shift, assignedUser);
        verify(authorizationService).getCurrentUser();

        ArgumentCaptor<ShiftAssignment> captor = ArgumentCaptor.forClass(ShiftAssignment.class);
        verify(shiftAssignmentRepository).save(captor.capture());

        ShiftAssignment created = captor.getValue();
        assertNotNull(created);
        assertSame(shift, created.getShift());
        assertSame(assignedUser, created.getAssignedUser());
        assertSame(assignedBy, created.getAssignedBy());

        InOrder inOrder = inOrder(
                shiftAssignmentPolicyService,
                shiftAssignmentRepository,
                shiftStatusManager,
                shiftAssignmentMapper
        );
        inOrder.verify(shiftAssignmentPolicyService).validateCanAssign(shift, assignedUser);
        inOrder.verify(shiftAssignmentRepository).save(any(ShiftAssignment.class));
        inOrder.verify(shiftStatusManager).recalculateStatus(shift);
        inOrder.verify(shiftAssignmentMapper).toResponse(assignment);
    }

    @Test
    void givenAssignmentNotFound_whenGetAssignmentById_thenThrows() {
        when(shiftAssignmentRepository.findById(300L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.getAssignmentById(300L));

        verify(shiftAssignmentRepository).findById(300L);
        verifyNoInteractions(shiftAssignmentMapper);
    }

    @Test
    void givenAssignmentExists_whenGetAssignmentById_thenReturnsMappedResponse() {
        when(shiftAssignmentRepository.findById(300L)).thenReturn(Optional.of(assignment));
        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);
        when(shiftAssignmentMapper.toResponse(assignment)).thenReturn(assignmentResponse);

        ShiftAssignmentResponse result = service.getAssignmentById(300L);

        assertSame(assignmentResponse, result);
        verify(shiftAssignmentAccessPolicy).ensureCanViewAssignment(assignedBy, assignment);
        verify(shiftAssignmentMapper).toResponse(assignment);
    }

    @Test
    void givenTooLargePageSize_whenGetAssignments_thenThrowsValidationError() {
        PageRequest pageable = PageRequest.of(0, 101);

        ApplicationException ex = assertThrows(
                ApplicationException.class,
                () -> service.getAssignments(filterRequest, pageable)
        );

        assertEquals(ErrorCode.VALIDATION_ERROR, ex.getErrorCode());
        verifyNoInteractions(shiftAssignmentRepository, shiftAssignmentMapper);
    }

    @SuppressWarnings("unchecked")
    @Test
    void givenValidPageable_whenGetAssignments_thenReturnsMappedPageResponse() {
        PageRequest pageable = PageRequest.of(0, 20);
        Page<ShiftAssignment> page = new PageImpl<>(List.of(assignment), pageable, 1);

        var scoped = new ShiftAssignmentFilterRequest();
        scoped.setAssignedUserId(200L);
        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);
        when(shiftAssignmentAccessPolicy.applyViewScope(assignedBy, filterRequest)).thenReturn(scoped);
        when(shiftAssignmentRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(page);
        when(shiftAssignmentMapper.toResponse(assignment)).thenReturn(assignmentResponse);

        PageResponse<ShiftAssignmentResponse> result = service.getAssignments(filterRequest, pageable);

        assertNotNull(result);
        verify(shiftAssignmentAccessPolicy).applyViewScope(assignedBy, filterRequest);
        verify(shiftAssignmentRepository).findAll(any(Specification.class), eq(pageable));
        verify(shiftAssignmentMapper).toResponse(assignment);
    }

    @Test
    void givenAssignmentNotFound_whenDeclineAssignment_thenThrows() {
        when(shiftAssignmentRepository.findById(300L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.declineAssignment(300L));

        verify(shiftAssignmentRepository).findById(300L);
        verifyNoInteractions(
                shiftAssignmentPolicyService,
                shiftStatusManager,
                shiftAssignmentMapper
        );
        verify(authorizationService).getCurrentUser();
        verifyNoMoreInteractions(authorizationService);
    }

    @Test
    void givenValidAssignment_whenDeclineAssignment_thenUsesActingUserValidatesDeclinesSavesRecalculatesAndMaps() {
        when(shiftAssignmentRepository.findById(300L)).thenReturn(Optional.of(assignment));
        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);
        stubAssignmentEventData();
        when(shiftAssignmentRepository.save(assignment)).thenReturn(assignment);
        when(shiftAssignmentMapper.toResponse(assignment)).thenReturn(assignmentResponse);

        ShiftAssignmentResponse result = service.declineAssignment(300L);

        assertSame(assignmentResponse, result);
        verify(shiftAssignmentAccessPolicy).ensureCanDeclineAssignment(assignedBy, assignment);
        verify(applicationEventPublisher).publishEvent(new ShiftAssignmentDeclinedEvent(300L, 100L, 200L));

        InOrder inOrder = inOrder(
                shiftAssignmentPolicyService,
                assignment,
                shiftAssignmentRepository,
                shiftStatusManager,
                shiftAssignmentMapper
        );
        inOrder.verify(shiftAssignmentPolicyService).validateCanDecline(assignment);
        inOrder.verify(assignment).decline();
        inOrder.verify(shiftAssignmentRepository).save(assignment);
        inOrder.verify(shiftStatusManager).recalculateStatus(shift);
        inOrder.verify(shiftAssignmentMapper).toResponse(assignment);
    }

    @Test
    void givenValidAssignment_whenCancelAssignment_thenValidatesCancelsSavesRecalculatesAndMaps() {
        when(shiftAssignmentRepository.findById(300L)).thenReturn(Optional.of(assignment));
        when(authorizationService.getCurrentUser()).thenReturn(assignedBy);
        stubAssignmentEventData();
        when(shiftAssignmentRepository.save(assignment)).thenReturn(assignment);
        when(shiftAssignmentMapper.toResponse(assignment)).thenReturn(assignmentResponse);

        ShiftAssignmentResponse result = service.cancelAssignment(300L);

        assertSame(assignmentResponse, result);
        verify(shiftAssignmentAccessPolicy).ensureCanCancelAssignment(assignedBy, assignment);
        verify(applicationEventPublisher).publishEvent(new ShiftAssignmentCancelledEvent(300L, 100L, 200L));

        InOrder inOrder = inOrder(
                shiftAssignmentPolicyService,
                assignment,
                shiftAssignmentRepository,
                shiftStatusManager,
                shiftAssignmentMapper
        );
        inOrder.verify(shiftAssignmentPolicyService).validateCanCancel(assignment);
        inOrder.verify(assignment).cancel();
        inOrder.verify(shiftAssignmentRepository).save(assignment);
        inOrder.verify(shiftStatusManager).recalculateStatus(shift);
        inOrder.verify(shiftAssignmentMapper).toResponse(assignment);
    }

    @Test
    void givenShiftNotFound_whenCancelAllActiveAssignmentsForShift_thenThrows() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.empty());

        assertThrows(ApplicationException.class, () -> service.cancelAllActiveAssignmentsForShift(100L));

        verify(shiftRepository).findById(100L);
        verifyNoInteractions(shiftAssignmentRepository, shiftStatusManager);
    }

    @Test
    void givenActiveAssignmentsExist_whenCancelAllActiveAssignmentsForShift_thenCancelsAllSavesAllAndRecalculates() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.of(shift));
        when(shiftAssignmentRepository.findByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of(assignment, assignment));

        service.cancelAllActiveAssignmentsForShift(100L);

        verify(assignment, times(2)).cancel();
        verify(shiftAssignmentRepository).saveAll(List.of(assignment, assignment));
        verify(shiftStatusManager).recalculateStatus(shift);
    }

    @Test
    void givenNoActiveAssignments_whenCancelAllActiveAssignmentsForShift_thenSavesEmptyListAndRecalculates() {
        when(shiftRepository.findById(100L)).thenReturn(Optional.of(shift));
        when(shiftAssignmentRepository.findByShiftIdAndStatus(100L, ShiftAssignmentStatus.ASSIGNED))
                .thenReturn(List.of());

        service.cancelAllActiveAssignmentsForShift(100L);

        verify(shiftAssignmentRepository).saveAll(List.of());
        verify(shiftStatusManager).recalculateStatus(shift);
    }
    private void stubAssignmentEventData() {
        when(assignment.getId()).thenReturn(300L);
        when(assignment.getShift()).thenReturn(shift);
        when(assignment.getAssignedUser()).thenReturn(assignedUser);
        when(shift.getId()).thenReturn(100L);
        when(assignedUser.getId()).thenReturn(200L);
    }
}