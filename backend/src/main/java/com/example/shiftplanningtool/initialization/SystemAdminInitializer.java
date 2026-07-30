package com.example.shiftplanningtool.initialization;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.security.identity.account.IdentityProvisioningStatus;
import com.example.shiftplanningtool.security.identity.account.UserIdentityAccount;
import com.example.shiftplanningtool.security.identity.account.UserIdentityAccountRepository;
import com.example.shiftplanningtool.security.role.Role;
import com.example.shiftplanningtool.security.role.RoleRepository;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.HashSet;

import static com.example.shiftplanningtool.initialization.seed.defaults.RoleSeeder.SYSTEM_ADMIN;

@Component
@Order(20)
@RequiredArgsConstructor
public class SystemAdminInitializer implements ApplicationInitializationTask {

    public static final String KEY = "SYSTEM_ADMIN_V1";

    private final InitializationProperties properties;
    private final DepartmentRepository departmentRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final UserIdentityAccountRepository identityAccountRepository;

    @Override
    public String key() {
        return KEY;
    }

    @Override
    public boolean isEnabled() {
        return properties.isSystemAdminEnabled();
    }

    @Override
    public void initialize() {
        InitializationProperties.SystemAdmin config = properties.getSystemAdmin();
        String email = normalizeEmail(config.getEmail());

        Department administration = departmentRepository
                .findByNameIgnoreCase(properties.getAdministrationDepartmentName())
                .orElseThrow(() -> new IllegalStateException(
                        "Administration department must be initialized before the system administrator"
                ));

        Role systemAdminRole = roleRepository.findByNameIgnoreCase(SYSTEM_ADMIN)
                .orElseThrow(() -> new IllegalStateException(
                        "SYSTEM_ADMIN role must be initialized before the system administrator"
                ));

        User admin = userRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> User.builder()
                        .email(email)
                        .roles(new HashSet<>())
                        .build());

        validatePersonnelId(config.getPersonnelId(), admin.getId());

        admin.setEmail(email);
        admin.setFullName(config.getFullName());
        admin.setGivenName(config.getGivenName());
        admin.setFamilyName(config.getFamilyName());
        admin.setDepartment(administration);
        admin.setPersonnelId(config.getPersonnelId());
        admin.setJobTitle(config.getJobTitle());
        admin.setPreferredLanguage(config.getPreferredLanguage());
        admin.setActive(true);
        admin.addRole(systemAdminRole);

        User savedAdmin = userRepository.save(admin);
        ensureIdentityAccount(savedAdmin, normalizeOptional(config.getExternalSubject()));
    }

    private void ensureIdentityAccount(User user, String externalSubject) {
        UserIdentityAccount account = identityAccountRepository.findByUserId(user.getId())
                .orElseGet(() -> UserIdentityAccount.builder()
                        .user(user)
                        .provisioningStatus(IdentityProvisioningStatus.NOT_PROVISIONED)
                        .build());

        if (externalSubject != null) {
            account.setExternalSubject(externalSubject);
        }

        identityAccountRepository.save(account);
    }

    private void validatePersonnelId(Integer personnelId, Long currentUserId) {
        userRepository.findByPersonnelId(personnelId)
                .filter(user -> currentUserId == null || !user.getId().equals(currentUserId))
                .ifPresent(user -> {
                    throw new IllegalStateException(
                            "System administrator personnelId is already used by userId=" + user.getId()
                    );
                });
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalStateException("System administrator email must not be blank");
        }
        return email.trim().toLowerCase();
    }

    private String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
