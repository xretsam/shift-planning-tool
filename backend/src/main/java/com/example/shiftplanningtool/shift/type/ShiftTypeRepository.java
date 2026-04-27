package com.example.shiftplanningtool.shift.type;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface ShiftTypeRepository extends JpaRepository<ShiftType, Long>, JpaSpecificationExecutor<ShiftType> {
    boolean existsByDepartmentIdAndNameIgnoreCase(Long departmentId, String name);
    Optional<ShiftType> findByDepartmentIdAndNameIgnoreCase(Long departmentId, String name);
}