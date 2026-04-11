package com.example.shiftplanningtool.shift.assignment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ShiftAssignmentRepository extends JpaRepository<ShiftAssignment, Long>, JpaSpecificationExecutor<ShiftAssignment> {

    boolean existsByShiftIdAndAssignedUserId(Long shiftId, Long assignedUserId);

    long countByShiftIdAndStatusIn(Long shiftId, java.util.Collection<ShiftAssignmentStatus> statuses);
}