package com.example.shiftplanningtool.department.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class DepartmentResponse {
    private Long id;
    private String name;
    private LocalDateTime createdAt;
}