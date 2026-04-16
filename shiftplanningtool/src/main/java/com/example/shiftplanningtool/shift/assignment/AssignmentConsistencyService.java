package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftStatusManager;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import com.example.shiftplanningtool.user.contract.ContractStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class AssignmentConsistencyService {

    private final ShiftAssignmentRepository shiftAssignmentRepository;
    private final UserRepository userRepository;
    private final ContractRepository contractRepository;
    private final ShiftStatusManager shiftStatusManager;
    private final Clock clock;

    public void revalidateFutureAssignmentsForUser(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return;
        }

        var assignments = shiftAssignmentRepository.findByAssignedUserIdAndStatus(
                userId,
                ShiftAssignmentStatus.ASSIGNED
        );

        Set<Shift> affectedShifts = new HashSet<>();
        LocalDateTime now = LocalDateTime.now(clock);

        for (ShiftAssignment assignment : assignments) {
            Shift shift = assignment.getShift();

            if (!shift.getStartDateTime().isAfter(now)) {
                continue;
            }

            boolean userActive = Boolean.TRUE.equals(user.getActive());
            boolean sameDepartment = user.getDepartment() != null
                    && user.getDepartment().getId().equals(shift.getDepartment().getId());

            boolean hasActiveContract = contractRepository
                    .findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                            user.getId(),
                            ContractStatus.ACTIVE,
                            shift.getDate(),
                            shift.getDate()
                    )
                    .isPresent();

            if (!userActive || !sameDepartment || !hasActiveContract) {
                assignment.cancel();
                affectedShifts.add(shift);
            }
        }

        if (!affectedShifts.isEmpty()) {
            shiftAssignmentRepository.saveAll(assignments);

            for (Shift shift : affectedShifts) {
                shiftStatusManager.recalculateStatus(shift);
            }
        }
    }
}