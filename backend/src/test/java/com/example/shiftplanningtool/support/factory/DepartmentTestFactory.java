package com.example.shiftplanningtool.support.factory;

import com.example.shiftplanningtool.department.Department;

public final class DepartmentTestFactory {

    private DepartmentTestFactory() {
    }

    public static Department department() {
        return Department.builder()
                .name("IT Department")
                .build();
    }

    public static Department department(String name) {
        return Department.builder()
                .name(name)
                .build();
    }
}