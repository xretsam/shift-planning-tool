package com.example.shiftplanningtool.user.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.Set;

@Getter
@Builder
public class UserResponse {

    private Long id;

    private String fullName;
    private String givenName;
    private String familyName;

    private Long departmentId;
    private String departmentName;

    private Set<String> roles;

    private String email;
    private Integer personnelId;
    private String jobTitle;

    private Boolean active;
    private String preferredLanguage;

    private LocalDateTime createdAt;
}