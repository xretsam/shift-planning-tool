package com.example.shiftplanningtool.security.identity.account;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.identity.ExternalIdentity;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserIdentityLinkingServiceImpl implements UserIdentityLinkingService {

    private final UserRepository userRepository;
    private final UserIdentityAccountRepository userIdentityAccountRepository;

    @Override
    @Transactional
    public User resolveOrBindUser(ExternalIdentity externalIdentity) {
        validateExternalIdentity(externalIdentity);

        String subject = normalizeSubject(externalIdentity.subject());
        String email = normalizeEmail(externalIdentity.email());

        UserIdentityAccount accountBySubject = userIdentityAccountRepository.findByExternalSubject(subject)
                .orElse(null);

        if (accountBySubject != null) {
            User user = accountBySubject.getUser();

            ensureActive(user);
            validateBoundIdentityConsistency(accountBySubject, subject);

            return user;
        }

        User userByEmail = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApplicationException.of(
                        ErrorCode.USER_NOT_PROVISIONED,
                        "No local user found for authenticated identity with email: " + email
                ));

        ensureActive(userByEmail);

        UserIdentityAccount identityAccount = userIdentityAccountRepository.findByUserId(userByEmail.getId())
                .orElseThrow(() -> ApplicationException.of(
                        ErrorCode.USER_NOT_PROVISIONED,
                        "User exists locally but has no registered identity account"
                ));

        if (isBlank(identityAccount.getExternalSubject())) {
            identityAccount.setExternalSubject(subject);
            saveIdentityAccount(identityAccount);
            return userByEmail;
        }

        if (!identityAccount.getExternalSubject().equals(subject)) {
            throw ApplicationException.of(
                    ErrorCode.EXTERNAL_IDENTITY_CONFLICT,
                    "User is already bound to another external subject"
            );
        }

        return userByEmail;
    }

    private void saveIdentityAccount(UserIdentityAccount account) {
        try {
            userIdentityAccountRepository.save(account);
        } catch (DataIntegrityViolationException e) {
            throw ApplicationException.of(
                    ErrorCode.EXTERNAL_IDENTITY_CONFLICT,
                    "Failed to save external identity binding due to uniqueness conflict"
            );
        }
    }

    private void validateExternalIdentity(ExternalIdentity externalIdentity) {
        if (externalIdentity == null) {
            throw ApplicationException.of(
                    ErrorCode.INVALID_EXTERNAL_IDENTITY,
                    "External identity must not be null"
            );
        }

        if (isBlank(externalIdentity.subject())) {
            throw ApplicationException.of(
                    ErrorCode.INVALID_EXTERNAL_IDENTITY,
                    "External identity subject must not be blank"
            );
        }

        if (isBlank(externalIdentity.email())) {
            throw ApplicationException.of(
                    ErrorCode.INVALID_EXTERNAL_IDENTITY,
                    "External identity email must not be blank for invite-based onboarding"
            );
        }
    }

    private void validateBoundIdentityConsistency(UserIdentityAccount account, String subject) {
        if (isBlank(account.getExternalSubject())) {
            throw ApplicationException.of(
                    ErrorCode.EXTERNAL_IDENTITY_CONFLICT,
                    "Identity account was found by subject lookup, but stored externalSubject is blank"
            );
        }

        if (!account.getExternalSubject().equals(subject)) {
            throw ApplicationException.of(
                    ErrorCode.EXTERNAL_IDENTITY_CONFLICT,
                    "Authenticated subject does not match stored external subject"
            );
        }
    }

    private void ensureActive(User user) {
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw ApplicationException.of(ErrorCode.USER_INACTIVE);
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