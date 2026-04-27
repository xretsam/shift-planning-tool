package com.example.shiftplanningtool.shift.assignment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDate;
import java.util.List;

public interface ShiftAssignmentRepository extends JpaRepository<ShiftAssignment, Long>, JpaSpecificationExecutor<ShiftAssignment> {

    boolean existsByShiftIdAndAssignedUserId(Long shiftId, Long assignedUserId);

    boolean existsByShiftId(Long shiftId);

    long countByShiftIdAndStatus(Long shiftId, ShiftAssignmentStatus status);

    List<ShiftAssignment> findByShiftIdAndStatus(Long shiftId, ShiftAssignmentStatus status);

    List<ShiftAssignment> findByAssignedUserIdAndStatusAndShift_DateBetween(
            Long assignedUserId,
            ShiftAssignmentStatus status,
            LocalDate from,
            LocalDate to
    );

    List<ShiftAssignment> findByAssignedUserIdAndStatus(Long userId, ShiftAssignmentStatus shiftAssignmentStatus);
}