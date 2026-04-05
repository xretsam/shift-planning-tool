package com.example.shiftplanningtool.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChangePreferredLanguageRequest {

    @NotBlank
    @Size(max = 10)
    private String preferredLanguage;
}