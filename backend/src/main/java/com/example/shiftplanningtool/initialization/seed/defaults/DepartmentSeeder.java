package com.example.shiftplanningtool.initialization.seed.defaults;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.initialization.InitializationProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DepartmentSeeder {

    private final DepartmentRepository departmentRepository;
    private final InitializationProperties properties;

    public void seed() {
        String departmentName = properties.getAdministrationDepartmentName().trim();

        Department department = departmentRepository.findByNameIgnoreCase(departmentName)
                .orElseGet(() -> Department.builder().name(departmentName).build());

        department.setName(departmentName);
        departmentRepository.save(department);
    }
}
