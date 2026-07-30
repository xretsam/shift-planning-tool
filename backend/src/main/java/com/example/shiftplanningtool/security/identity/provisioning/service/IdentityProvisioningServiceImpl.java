package com.example.shiftplanningtool.security.identity.provisioning.service;

import com.example.shiftplanningtool.exception.ApplicationException;
import com.example.shiftplanningtool.exception.ErrorCode;
import com.example.shiftplanningtool.security.identity.provisioning.port.CreateIdentityAccountCommand;
import com.example.shiftplanningtool.security.identity.provisioning.port.IdentityProviderProvisioningPort;
import com.example.shiftplanningtool.security.identity.provisioning.port.IdentityProviderUserAccount;
import com.example.shiftplanningtool.security.identity.provisioning.port.UpdateIdentityAccountCommand;
import com.example.shiftplanningtool.security.identity.account.IdentityProvisioningStatus;
import com.example.shiftplanningtool.security.identity.account.UserIdentityAccount;
import com.example.shiftplanningtool.security.identity.account.UserIdentityAccountRepository;
import com.example.shiftplanningtool.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class IdentityProvisioningServiceImpl implements IdentityProvisioningService {

    private final IdentityProviderProvisioningPort identityProviderProvisioningPort;
    private final UserIdentityAccountRepository userIdentityAccountRepository;
    private final IdentityProvisioningProperties provisioningProperties;

    @Override
    @Transactional
    public void provisionIdentityAccount(User user) {
        UserIdentityAccount identityAccount = getOrCreateIdentityAccount(user);

        if (isProvisioned(identityAccount)) {
            return;
        }

        try {
            IdentityProviderUserAccount provisionedAccount =
                    identityProviderProvisioningPort.createUser(
                            new CreateIdentityAccountCommand(
                                    user.getEmail(),
                                    buildUsername(user),
                                    user.getGivenName(),
                                    user.getFamilyName(),
                                    Boolean.TRUE.equals(user.getActive()),
                                    provisioningProperties.createOnboarding()
                            )
                    );

            identityAccount.setIdentityAccountId(provisionedAccount.accountId());
            identityAccount.setProvisioningStatus(IdentityProvisioningStatus.PROVISIONED);

            userIdentityAccountRepository.save(identityAccount);

            log.info("Provisioned identity account for userId={}, identityAccountId={}",
                    user.getId(), provisionedAccount.accountId());

        } catch (Exception e) {
            identityAccount.setProvisioningStatus(IdentityProvisioningStatus.PROVISIONING_FAILED);
            userIdentityAccountRepository.save(identityAccount);

            log.error("Failed to provision identity account for userId={}", user.getId(), e);

            throw ApplicationException.of(
                    ErrorCode.IDENTITY_PROVISIONING_FAILED,
                    "Failed to provision identity account"
            );
        }
    }

    @Override
    public void activateIdentityAccount(User user) {
        userIdentityAccountRepository.findByUserId(user.getId())
                .filter(this::isProvisioned)
                .ifPresent(account ->
                        identityProviderProvisioningPort.activateUser(account.getIdentityAccountId()));
    }

    @Override
    public void deactivateIdentityAccount(User user) {
        userIdentityAccountRepository.findByUserId(user.getId())
                .filter(this::isProvisioned)
                .ifPresent(account ->
                        identityProviderProvisioningPort.deactivateUser(account.getIdentityAccountId()));
    }

    @Override
    public void terminateIdentitySessions(User user) {
        userIdentityAccountRepository.findByUserId(user.getId())
                .filter(this::isProvisioned)
                .ifPresent(account ->
                        identityProviderProvisioningPort.terminateSessions(account.getIdentityAccountId()));
    }

    @Override
    public void synchronizeIdentityAccount(User user) {
        userIdentityAccountRepository.findByUserId(user.getId())
                .filter(this::isProvisioned)
                .ifPresent(account ->
                        identityProviderProvisioningPort.updateUser(
                                account.getIdentityAccountId(),
                                new UpdateIdentityAccountCommand(
                                        user.getEmail(),
                                        buildUsername(user),
                                        user.getGivenName(),
                                        user.getFamilyName(),
                                        user.getActive()
                                )
                        ));
    }

    private UserIdentityAccount getOrCreateIdentityAccount(User user) {
        return userIdentityAccountRepository.findByUserId(user.getId())
                .orElseGet(() -> userIdentityAccountRepository.save(
                        UserIdentityAccount.builder()
                                .user(user)
                                .provisioningStatus(IdentityProvisioningStatus.NOT_PROVISIONED)
                                .build()
                ));
    }

    private boolean isProvisioned(UserIdentityAccount account) {
        return account.getProvisioningStatus() == IdentityProvisioningStatus.PROVISIONED
                && account.getIdentityAccountId() != null
                && !account.getIdentityAccountId().isBlank();
    }

    private String buildUsername(User user) {
        return user.getEmail();
    }
}