package com.example.shiftplanningtool.initialization.seed.dev;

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
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

import static com.example.shiftplanningtool.initialization.seed.defaults.RoleSeeder.DEPARTMENT_HEAD;
import static com.example.shiftplanningtool.initialization.seed.defaults.RoleSeeder.EMPLOYEE;
import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.LOGISTICS;
import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.OPERATIONS;

@Profile("dev-data")
@Component
@RequiredArgsConstructor
public class DevUserSeeder {

    public static final String OPERATIONS_HEAD_EMAIL = "operations.head@spt.local";
    public static final String OPERATIONS_ALICE_EMAIL = "alice.operations@spt.local";
    public static final String OPERATIONS_BOB_EMAIL = "bob.operations@spt.local";
    public static final String LOGISTICS_HEAD_EMAIL = "logistics.head@spt.local";
    public static final String LOGISTICS_CAROL_EMAIL = "carol.logistics@spt.local";

    private final DepartmentRepository departmentRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final UserIdentityAccountRepository identityAccountRepository;

    public void seed() {
        Department operations = getDepartment(OPERATIONS);
        Department logistics = getDepartment(LOGISTICS);
        Role headRole = getRole(DEPARTMENT_HEAD);
        Role employeeRole = getRole(EMPLOYEE);

        upsertUser(
                OPERATIONS_HEAD_EMAIL,
                2001,
                "Olivia Operations",
                "Olivia",
                "Operations",
                "Operations Department Head",
                operations,
                Set.of(headRole)
        );
        upsertUser(
                OPERATIONS_ALICE_EMAIL,
                2002,
                "Alice Morgan",
                "Alice",
                "Morgan",
                "Operations Specialist",
                operations,
                Set.of(employeeRole)
        );
        upsertUser(
                OPERATIONS_BOB_EMAIL,
                2003,
                "Bob Carter",
                "Bob",
                "Carter",
                "Operations Specialist",
                operations,
                Set.of(employeeRole)
        );
        upsertUser(
                LOGISTICS_HEAD_EMAIL,
                2101,
                "Liam Logistics",
                "Liam",
                "Logistics",
                "Logistics Department Head",
                logistics,
                Set.of(headRole)
        );
        upsertUser(
                LOGISTICS_CAROL_EMAIL,
                2102,
                "Carol Reed",
                "Carol",
                "Reed",
                "Logistics Specialist",
                logistics,
                Set.of(employeeRole)
        );
    }

    private User upsertUser(
            String email,
            int personnelId,
            String fullName,
            String givenName,
            String familyName,
            String jobTitle,
            Department department,
            Set<Role> roles
    ) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> User.builder()
                        .email(email)
                        .roles(new HashSet<>())
                        .build());

        validatePersonnelId(personnelId, user.getId());

        user.setEmail(email);
        user.setPersonnelId(personnelId);
        user.setFullName(fullName);
        user.setGivenName(givenName);
        user.setFamilyName(familyName);
        user.setJobTitle(jobTitle);
        user.setDepartment(department);
        user.setPreferredLanguage("en");
        user.setActive(true);
        user.setRoles(new HashSet<>(roles));

        User savedUser = userRepository.save(user);
        ensureIdentityAccount(savedUser);
        return savedUser;
    }

    private void ensureIdentityAccount(User user) {
        if (identityAccountRepository.findByUserId(user.getId()).isPresent()) {
            return;
        }

        identityAccountRepository.save(
                UserIdentityAccount.builder()
                        .user(user)
                        .provisioningStatus(IdentityProvisioningStatus.NOT_PROVISIONED)
                        .build()
        );
    }

    private void validatePersonnelId(int personnelId, Long currentUserId) {
        userRepository.findByPersonnelId(personnelId)
                .filter(user -> currentUserId == null || !user.getId().equals(currentUserId))
                .ifPresent(user -> {
                    throw new IllegalStateException(
                            "Dev personnelId " + personnelId + " is already used by userId=" + user.getId()
                    );
                });
    }

    private Department getDepartment(String name) {
        return departmentRepository.findByNameIgnoreCase(name)
                .orElseThrow(() -> new IllegalStateException("Missing dev department: " + name));
    }

    private Role getRole(String name) {
        return roleRepository.findByNameIgnoreCase(name)
                .orElseThrow(() -> new IllegalStateException("Missing default role: " + name));
    }
}
