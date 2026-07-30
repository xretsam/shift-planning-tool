package com.example.shiftplanningtool.support.factory;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.security.role.Role;
import com.example.shiftplanningtool.user.User;

import java.util.HashSet;
import java.util.Set;

public final class UserTestFactory {

    private UserTestFactory() {
    }

    public static User activeUser(Department department) {
        return User.builder()
                .fullName("John Doe")
                .givenName("John")
                .familyName("Doe")
                .department(department)
                .roles(new HashSet<>())
                .email(uniqueEmail("john.doe"))
                .personnelId(uniquePersonnelId())
                .jobTitle("Worker")
                .active(true)
                .preferredLanguage("en")
                .build();
    }

    public static User inactiveUser(Department department) {
        return User.builder()
                .fullName("Inactive User")
                .givenName("Inactive")
                .familyName("User")
                .department(department)
                .roles(new HashSet<>())
                .email(uniqueEmail("inactive.user"))
                .personnelId(uniquePersonnelId())
                .jobTitle("Worker")
                .active(false)
                .preferredLanguage("en")
                .build();
    }

    public static User activeUserWithEmail(
            Department department,
            String email,
            Integer personnelId
    ) {
        return User.builder()
                .fullName("Named User")
                .givenName("Named")
                .familyName("User")
                .department(department)
                .roles(new HashSet<>())
                .email(email)
                .personnelId(personnelId)
                .jobTitle("Worker")
                .active(true)
                .preferredLanguage("en")
                .build();
    }

    public static User activeUserWithRoles(
            Department department,
            Set<Role> roles
    ) {
        return User.builder()
                .fullName("Role User")
                .givenName("Role")
                .familyName("User")
                .department(department)
                .roles(new HashSet<>(roles))
                .email(uniqueEmail("role.user"))
                .personnelId(uniquePersonnelId())
                .jobTitle("Worker")
                .active(true)
                .preferredLanguage("en")
                .build();
    }

    public static User managerUser(Department department) {
        return activeUserWithRoles(
                department,
                Set.of(RoleTestFactory.managerRole())
        );
    }

    public static User adminUser(Department department) {
        return activeUserWithRoles(
                department,
                Set.of(RoleTestFactory.adminRole())
        );
    }

    private static String uniqueEmail(String prefix) {
        return prefix + "+" + System.nanoTime() + "@example.com";
    }

    private static int uniquePersonnelId() {
        return (int) (Math.abs(System.nanoTime()) % 1_000_000_000);
    }
}