package com.example.shiftplanningtool.initialization.seed.dev;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Profile("dev-data")
@Component
@RequiredArgsConstructor
public class DevDepartmentSeeder {

    public static final String OPERATIONS = "Operations";
    public static final String LOGISTICS = "Logistics";

    private final DepartmentRepository departmentRepository;

    public void seed() {
        upsert(OPERATIONS);
        upsert(LOGISTICS);
    }

    private void upsert(String name) {
        Department department = departmentRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> Department.builder().name(name).build());
        department.setName(name);
        departmentRepository.save(department);
    }
}
