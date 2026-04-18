package com.example.shiftplanningtool.security.identity;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.auth.ExternalIdentity;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

import java.util.Objects;
import java.util.Optional;

@Service
public class UserIdentityLinkingServiceImpl implements UserIdentityLinkingService {

    private final UserRepository userRepository;

    public UserIdentityLinkingServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public User resolveOrBindUser(ExternalIdentity externalIdentity) {
        validateExternalIdentity(externalIdentity);

        String subject = normalizeSubject(externalIdentity.subject());
        String email = normalizeEmail(externalIdentity.email());

        Optional<User> userBySubject = userRepository.findByExternalSubject(subject);

        if (userBySubject.isPresent()) {
            User user = userBySubject.get();
            ensureActive(user);
            validateBoundUserConsistency(user, externalIdentity);
            return user;
        }

        User userByEmail = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApplicationException.of(ErrorCode.USER_NOT_PROVISIONED,
                        "No local user found for authenticated identity with email: " + email
                ));

        ensureActive(userByEmail);

        if (userByEmail.getExternalSubject() == null || userByEmail.getExternalSubject().isBlank()) {
            bindExternalSubject(userByEmail, subject);
            return userByEmail;
        }

        if (!Objects.equals(userByEmail.getExternalSubject(), subject)) {
            throw ApplicationException.of(ErrorCode.EXTERNAL_IDENTITY_CONFLICT,
                    "External identity conflict: email matched an existing user," +
                            " but externalSubject is already bound to another identity");
        }

        return userByEmail;
    }

    private void validateExternalIdentity(ExternalIdentity externalIdentity) {
        if (externalIdentity == null) {
            throw ApplicationException.of(ErrorCode.INVALID_EXTERNAL_IDENTITY,
                    "External identity must not be null");
        }

        if (isBlank(externalIdentity.subject())) {
            throw ApplicationException.of(ErrorCode.INVALID_EXTERNAL_IDENTITY,
                    "External identity subject must not be blank");
        }

        if (isBlank(externalIdentity.email())) {
            throw ApplicationException.of(ErrorCode.INVALID_EXTERNAL_IDENTITY,
                    "External identity email must not be blank for invite-based onboarding");
        }
    }

    private void ensureActive(User user) {
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw ApplicationException.of(ErrorCode.USER_INACTIVE);
        }
    }


    private void validateBoundUserConsistency(User user, ExternalIdentity externalIdentity) {
        if (isBlank(user.getExternalSubject())) {
            throw ApplicationException.of(ErrorCode.EXTERNAL_IDENTITY_CONFLICT,
                    "User was found by externalSubject lookup, but local externalSubject is blank");
        }

        if (!user.getExternalSubject().equals(normalizeSubject(externalIdentity.subject()))) {
            throw ApplicationException.of(ErrorCode.EXTERNAL_IDENTITY_CONFLICT,
                    "Authenticated subject does not match bound externalSubject");
        }


        // TODO:
        // if (!normalizeEmail(user.getEmail()).equals(normalizeEmail(externalIdentity.email()))) {
        //     log.warn("Email mismatch for bound user id={} localEmail={} externalEmail={}",
        //              user.getId(), user.getEmail(), externalIdentity.email());
        // }
    }

    private void bindExternalSubject(User user, String subject) {
        try {
            user.setExternalSubject(subject);
            userRepository.save(user);
        } catch (DataIntegrityViolationException e) {
            throw ApplicationException.of(ErrorCode.EXTERNAL_IDENTITY_CONFLICT);
        }
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }

    private String normalizeSubject(String subject) {
        return subject == null ? null : subject.trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}