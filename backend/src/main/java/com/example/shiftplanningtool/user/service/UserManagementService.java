package com.example.shiftplanningtool.user.service;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.security.identity.provisioning.service.IdentityProvisioningService;
import com.example.shiftplanningtool.security.permission.Permission;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserMapper;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.UserSpecifications;
import com.example.shiftplanningtool.user.dto.CreateUserRequest;
import com.example.shiftplanningtool.user.dto.UpdateUserRequest;
import com.example.shiftplanningtool.user.dto.UserFilterRequest;
import com.example.shiftplanningtool.user.dto.UserResponse;
import com.example.shiftplanningtool.user.event.UserDeactivatedEvent;
import com.example.shiftplanningtool.user.event.UserDepartmentChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserManagementService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final UserMapper userMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final IdentityProvisioningService identityProvisioningService;
    private final AuthorizationService authorizationService;
    private final UserManagementAccessPolicy userManagementAccessPolicy;

    public UserResponse createUser(CreateUserRequest request) {
        authorizationService.requirePermission(Permission.USER_CREATE);

        User actor = authorizationService.getCurrentUser();
        String normalizedEmail = normalizeEmail(request.getEmail());

        validateEmailUniqueness(normalizedEmail);
        validatePersonnelIdUniqueness(request.getPersonnelId());

        Department department = getDepartment(request.getDepartmentId());
        userManagementAccessPolicy.ensureCanCreateUser(actor, department);

        User user = User.builder()
                .fullName(request.getFullName())
                .givenName(request.getGivenName())
                .familyName(request.getFamilyName())
                .department(department)
                .email(normalizedEmail)
                .personnelId(request.getPersonnelId())
                .jobTitle(request.getJobTitle())
                .preferredLanguage(normalizePreferredLanguage(request.getPreferredLanguage()))
                .active(request.getActive() != null ? request.getActive() : true)
                .build();

        User savedUser = saveWithDuplicateHandling(user);

        identityProvisioningService.provisionIdentityAccount(savedUser);

        return userMapper.toResponse(savedUser);
    }

    public UserResponse updateUser(Long userId, UpdateUserRequest request) {
        authorizationService.requirePermission(Permission.USER_EDIT);

        User actor = authorizationService.getCurrentUser();
        User existingUser = getUserEntity(userId);

        userManagementAccessPolicy.ensureCanUpdateUser(actor, existingUser, request);

        Long oldDepartmentId = existingUser.getDepartment() != null
                ? existingUser.getDepartment().getId()
                : null;
        Long newDepartmentId = oldDepartmentId;
        boolean departmentChanged = false;
        boolean identitySyncNeeded = false;

        if (request.getEmail() != null) {
            String normalizedEmail = normalizeEmail(request.getEmail());

            if (!existingUser.getEmail().equalsIgnoreCase(normalizedEmail)
                    && userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
                throw ApplicationException.duplicateEntity("User", "email", normalizedEmail);
            }

            existingUser.setEmail(normalizedEmail);
            identitySyncNeeded = true;
        }

        if (request.getPersonnelId() != null) {
            if (!existingUser.getPersonnelId().equals(request.getPersonnelId())
                    && userRepository.existsByPersonnelId(request.getPersonnelId())) {
                throw ApplicationException.duplicateEntity("User", "personnelId", request.getPersonnelId());
            }

            existingUser.setPersonnelId(request.getPersonnelId());
        }

        if (request.getDepartmentId() != null) {
            Department department = getDepartment(request.getDepartmentId());
            newDepartmentId = department.getId();
            departmentChanged = !newDepartmentId.equals(oldDepartmentId);
            existingUser.setDepartment(department);
        }

        if (request.getFullName() != null) {
            existingUser.setFullName(request.getFullName());
        }

        if (request.getGivenName() != null) {
            existingUser.setGivenName(request.getGivenName());
            identitySyncNeeded = true;
        }

        if (request.getFamilyName() != null) {
            existingUser.setFamilyName(request.getFamilyName());
            identitySyncNeeded = true;
        }

        if (request.getJobTitle() != null) {
            existingUser.setJobTitle(request.getJobTitle());
        }

        if (request.getPreferredLanguage() != null) {
            existingUser.setPreferredLanguage(normalizePreferredLanguage(request.getPreferredLanguage()));
        }

        User updatedUser = saveWithDuplicateHandling(existingUser);

        if (departmentChanged) {
            eventPublisher.publishEvent(
                    new UserDepartmentChangedEvent(
                            updatedUser.getId(),
                            oldDepartmentId,
                            newDepartmentId
                    )
            );
        }

        if (identitySyncNeeded) {
            identityProvisioningService.synchronizeIdentityAccount(updatedUser);
        }

        return userMapper.toResponse(updatedUser);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long userId) {
        authorizationService.requirePermission(Permission.USER_VIEW);

        User actor = authorizationService.getCurrentUser();
        User target = getUserEntity(userId);

        userManagementAccessPolicy.ensureCanViewUser(actor, target);

        return userMapper.toResponse(target);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getUsers(UserFilterRequest filter, Pageable pageable) {
        authorizationService.requirePermission(Permission.USER_VIEW);

        User actor = authorizationService.getCurrentUser();
        UserFilterRequest scopedFilter = userManagementAccessPolicy.applyViewScope(actor, filter);

        validatePageable(pageable);

        var page = userRepository.findAll(UserSpecifications.withFilters(scopedFilter), pageable)
                .map(userMapper::toResponse);

        return PageResponse.from(page);
    }

    public UserResponse activateUser(Long userId) {
        authorizationService.requirePermission(Permission.USER_ACTIVATE);

        User actor = authorizationService.getCurrentUser();
        User user = getUserEntity(userId);

        userManagementAccessPolicy.ensureCanActivateUser(actor, user);

        user.setActive(true);
        User updatedUser = saveWithDuplicateHandling(user);

        identityProvisioningService.activateIdentityAccount(updatedUser);

        return userMapper.toResponse(updatedUser);
    }

    public UserResponse deactivateUser(Long userId) {
        authorizationService.requirePermission(Permission.USER_DEACTIVATE);

        User actor = authorizationService.getCurrentUser();
        User user = getUserEntity(userId);

        userManagementAccessPolicy.ensureCanDeactivateUser(actor, user);

        boolean wasActive = Boolean.TRUE.equals(user.getActive());
        user.setActive(false);

        User updatedUser = saveWithDuplicateHandling(user);

        identityProvisioningService.deactivateIdentityAccount(updatedUser);
        identityProvisioningService.terminateIdentitySessions(updatedUser);

        if (wasActive) {
            eventPublisher.publishEvent(new UserDeactivatedEvent(updatedUser.getId()));
        }

        return userMapper.toResponse(updatedUser);
    }

    private User getUserEntity(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApplicationException.entityNotFound("User", "id", userId));
    }

    private Department getDepartment(Long departmentId) {
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> ApplicationException.entityNotFound("Department", "id", departmentId));
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR, "Page size must not exceed 100");
        }
    }

    private void validateEmailUniqueness(String email) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApplicationException.duplicateEntity("User", "email", email);
        }
    }

    private void validatePersonnelIdUniqueness(Integer personnelId) {
        if (userRepository.existsByPersonnelId(personnelId)) {
            throw ApplicationException.duplicateEntity("User", "personnelId", personnelId);
        }
    }

    private User saveWithDuplicateHandling(User user) {
        try {
            return userRepository.save(user);
        } catch (DataIntegrityViolationException e) {
            throw ApplicationException.of(
                    ErrorCode.DUPLICATE_ENTITY,
                    "User violates a uniqueness constraint"
            );
        }
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }

    private String normalizePreferredLanguage(String preferredLanguage) {
        if (preferredLanguage == null || preferredLanguage.isBlank()) {
            return "en";
        }
        return preferredLanguage.trim();
    }
}