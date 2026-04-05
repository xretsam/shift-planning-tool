package com.example.shiftplanningtool.user.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserFilterRequest {
    private String fullName;
    private Long departmentId;
    private String email;
    private Integer personnelId;
    private Boolean active;
    private String preferredLanguage;
    private String roleName;
}