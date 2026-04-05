package com.example.shiftplanningtool.department.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateDepartmentRequest {

    @Size(max = 100)
    private String name;
}