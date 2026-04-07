package com.example.shiftplanningtool.shift.type.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ShiftTypeFilterRequest {
    private Long departmentId;
    private String name;
    private Boolean active;
}