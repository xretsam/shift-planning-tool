package com.example.shiftplanningtool.user;

import com.example.shiftplanningtool.common.dto.PageResponse;
import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.user.dto.CreateUserRequest;
import com.example.shiftplanningtool.user.dto.UpdateUserRequest;
import com.example.shiftplanningtool.user.dto.UserFilterRequest;
import com.example.shiftplanningtool.user.dto.UserResponse;
import com.example.shiftplanningtool.user.event.UserDeactivatedEvent;
import com.example.shiftplanningtool.user.event.UserDepartmentChangedEvent;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final UserMapper userMapper;
    private final ApplicationEventPublisher eventPublisher;

    public UserResponse createUser(CreateUserRequest request) {
        String normalizedEmail = normalizeEmail(request.getEmail());

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw ApplicationException.duplicateEntity("User", "email", normalizedEmail);
        }

        if (userRepository.existsByPersonnelId(request.getPersonnelId())) {
            throw ApplicationException.duplicateEntity("User", "personnelId", request.getPersonnelId());
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "Department", "id", request.getDepartmentId()
                ));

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

        User savedUser = userRepository.save(user);
        return userMapper.toResponse(savedUser);
    }

    public UserResponse updateUser(Long userId, UpdateUserRequest request) {
        User existingUser = userRepository.findById(userId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "User", "id", userId
                ));

        Long oldDepartmentId = existingUser.getDepartment() != null
                ? existingUser.getDepartment().getId()
                : null;
        Long newDepartmentId = oldDepartmentId;
        boolean departmentChanged = false;

        if (request.getEmail() != null) {
            String normalizedEmail = normalizeEmail(request.getEmail());

            if (!existingUser.getEmail().equalsIgnoreCase(normalizedEmail)
                    && userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
                throw ApplicationException.duplicateEntity("User", "email", normalizedEmail);
            }

            existingUser.setEmail(normalizedEmail);
        }

        if (request.getPersonnelId() != null) {
            if (!existingUser.getPersonnelId().equals(request.getPersonnelId())
                    && userRepository.existsByPersonnelId(request.getPersonnelId())) {
                throw ApplicationException.duplicateEntity("User", "personnelId", request.getPersonnelId());
            }

            existingUser.setPersonnelId(request.getPersonnelId());
        }

        if (request.getDepartmentId() != null) {
            Department department = departmentRepository.findById(request.getDepartmentId())
                    .orElseThrow(() -> ApplicationException.entityNotFound(
                            "Department", "id", request.getDepartmentId()
                    ));

            newDepartmentId = department.getId();
            departmentChanged = !newDepartmentId.equals(oldDepartmentId);

            existingUser.setDepartment(department);
        }

        if (request.getFullName() != null) {
            existingUser.setFullName(request.getFullName());
        }

        if (request.getGivenName() != null) {
            existingUser.setGivenName(request.getGivenName());
        }

        if (request.getFamilyName() != null) {
            existingUser.setFamilyName(request.getFamilyName());
        }

        if (request.getJobTitle() != null) {
            existingUser.setJobTitle(request.getJobTitle());
        }

        if (request.getPreferredLanguage() != null) {
            existingUser.setPreferredLanguage(normalizePreferredLanguage(request.getPreferredLanguage()));
        }

        User updatedUser = userRepository.save(existingUser);

        if (departmentChanged) {
            eventPublisher.publishEvent(
                    new UserDepartmentChangedEvent(
                            updatedUser.getId(),
                            oldDepartmentId,
                            newDepartmentId
                    )
            );
        }

        return userMapper.toResponse(updatedUser);
    }

    public UserResponse getUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "User", "id", userId
                ));
        return userMapper.toResponse(user);
    }

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(userMapper::toResponse)
                .toList();
    }

    public PageResponse<UserResponse> getUsers(Pageable pageable) {
        var page = userRepository.findAll(pageable)
                .map(userMapper::toResponse);

        return PageResponse.from(page);
    }

    public PageResponse<UserResponse> getUsers(UserFilterRequest filter, Pageable pageable) {
        validatePageable(pageable);

        var page = userRepository.findAll(UserSpecifications.withFilters(filter), pageable)
                .map(userMapper::toResponse);

        return PageResponse.from(page);
    }

    private void validatePageable(Pageable pageable) {
        if (pageable.getPageSize() > 100) {
            throw ApplicationException.of(
                    ErrorCode.VALIDATION_ERROR,
                    "Page size must not exceed 100"
            );
        }
    }

    public UserResponse activateUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "User", "id", userId
                ));

        user.setActive(true);
        User updatedUser = userRepository.save(user);
        return userMapper.toResponse(updatedUser);
    }

    public UserResponse deactivateUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "User", "id", userId
                ));

        boolean wasActive = Boolean.TRUE.equals(user.getActive());
        user.setActive(false);
        User updatedUser = userRepository.save(user);

        if (wasActive) {
            eventPublisher.publishEvent(new UserDeactivatedEvent(updatedUser.getId()));
        }

        return userMapper.toResponse(updatedUser);
    }

    public UserResponse changePreferredLanguage(Long userId, String preferredLanguage) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApplicationException.entityNotFound(
                        "User", "id", userId
                ));

        user.setPreferredLanguage(normalizePreferredLanguage(preferredLanguage));
        User updatedUser = userRepository.save(user);
        return userMapper.toResponse(updatedUser);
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