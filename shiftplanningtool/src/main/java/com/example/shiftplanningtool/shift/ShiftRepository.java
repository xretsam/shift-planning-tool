package com.example.shiftplanningtool.shift;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ShiftRepository extends JpaRepository<Shift, Long>, JpaSpecificationExecutor<Shift> {
    boolean existsByDepartmentIdAndDateAndShiftTypeId(Long departmentId, java.time.LocalDate date, Long shiftTypeId);
}