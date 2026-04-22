package com.example.shiftplanningtool.user.service;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserMapper;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class CurrentUserProfileService {

    private final AuthorizationService authorizationService;
    private final UserRepository userRepository;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public UserResponse getCurrentUserProfile() {
        User currentUser = authorizationService.getCurrentUser();
        return userMapper.toResponse(currentUser);
    }

    public UserResponse changeMyPreferredLanguage(String preferredLanguage) {
        User currentUser = authorizationService.getCurrentUser();

        currentUser.setPreferredLanguage(normalizePreferredLanguage(preferredLanguage));

        User updatedUser = userRepository.save(currentUser);
        return userMapper.toResponse(updatedUser);
    }

    private String normalizePreferredLanguage(String preferredLanguage) {
        if (preferredLanguage == null || preferredLanguage.isBlank()) {
            throw ApplicationException.of(ErrorCode.VALIDATION_ERROR,"preferredLanguage must not be blank");
        }
        return preferredLanguage.trim();
    }
}