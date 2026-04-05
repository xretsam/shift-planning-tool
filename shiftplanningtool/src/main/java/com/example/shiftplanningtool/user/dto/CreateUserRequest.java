package com.example.shiftplanningtool.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateUserRequest {

    @NotBlank
    @Size(max = 200)
    private String fullName;

    @Size(max = 100)
    private String givenName;

    @Size(max = 100)
    private String familyName;

    @NotNull
    private Long departmentId;

    @Email
    @NotBlank
    @Size(max = 255)
    private String email;

    @NotNull
    private Integer personnelId;

    @NotBlank
    @Size(max = 100)
    private String jobTitle;

    @Size(max = 10)
    private String preferredLanguage = "en";

    private Boolean active = true;
}