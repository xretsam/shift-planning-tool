package com.example.shiftplanningtool.shift;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDate;
import java.util.Optional;

public interface ShiftRepository extends JpaRepository<Shift, Long>, JpaSpecificationExecutor<Shift> {
    boolean existsByShiftTypeId(Long shiftTypeId);
    boolean existsByDepartmentIdAndDateAndShiftTypeId(Long departmentId, LocalDate date, Long shiftTypeId);

    Optional<Shift> findByDepartmentIdAndDateAndShiftTypeId(
            Long departmentId,
            LocalDate date,
            Long shiftTypeId
    );
}
