package com.example.shiftplanningtool.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateUserRequest {

    @Size(max = 200)
    private String fullName;

    @Size(max = 100)
    private String givenName;

    @Size(max = 100)
    private String familyName;

    private Long departmentId;

    @Email
    @Size(max = 255)
    private String email;

    private Integer personnelId;

    @Size(max = 100)
    private String jobTitle;

    @Size(max = 10)
    private String preferredLanguage;
}