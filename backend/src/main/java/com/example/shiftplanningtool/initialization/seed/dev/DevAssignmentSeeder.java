package com.example.shiftplanningtool.initialization.seed.dev;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignment;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentRepository;
import com.example.shiftplanningtool.shift.assignment.ShiftAssignmentStatus;
import com.example.shiftplanningtool.shift.type.ShiftType;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.LOGISTICS;
import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.OPERATIONS;
import static com.example.shiftplanningtool.initialization.seed.dev.DevShiftTypeSeeder.DAY;
import static com.example.shiftplanningtool.initialization.seed.dev.DevShiftTypeSeeder.EVENING;
import static com.example.shiftplanningtool.initialization.seed.dev.DevShiftTypeSeeder.MORNING;
import static com.example.shiftplanningtool.initialization.seed.dev.DevUserSeeder.*;

@Profile("dev-data")
@Component
@RequiredArgsConstructor
public class DevAssignmentSeeder {

    private final Clock clock;
    private final DepartmentRepository departmentRepository;
    private final ShiftTypeRepository shiftTypeRepository;
    private final ShiftRepository shiftRepository;
    private final UserRepository userRepository;
    private final ShiftAssignmentRepository assignmentRepository;

    public void seed() {
        LocalDate monday = LocalDate.now(clock)
                .with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));

        Department operations = getDepartment(OPERATIONS);
        Department logistics = getDepartment(LOGISTICS);

        User operationsHead = getUser(OPERATIONS_HEAD_EMAIL);
        User alice = getUser(OPERATIONS_ALICE_EMAIL);
        User bob = getUser(OPERATIONS_BOB_EMAIL);
        User logisticsHead = getUser(LOGISTICS_HEAD_EMAIL);
        User carol = getUser(LOGISTICS_CAROL_EMAIL);

        Shift operationsMondayMorning = getShift(operations, MORNING, monday);
        assign(operationsMondayMorning, alice, operationsHead);
        assign(operationsMondayMorning, bob, operationsHead);
        synchronizeShiftStatus(operationsMondayMorning);

        Shift operationsTuesdayMorning = getShift(operations, MORNING, monday.plusDays(1));
        assign(operationsTuesdayMorning, alice, operationsHead);
        synchronizeShiftStatus(operationsTuesdayMorning);

        Shift operationsMondayEvening = getShift(operations, EVENING, monday);
        assign(operationsMondayEvening, bob, operationsHead);
        synchronizeShiftStatus(operationsMondayEvening);

        Shift logisticsMondayDay = getShift(logistics, DAY, monday);
        assign(logisticsMondayDay, carol, logisticsHead);
        synchronizeShiftStatus(logisticsMondayDay);
    }

    private void assign(Shift shift, User assignedUser, User assignedBy) {
        if (assignmentRepository.existsByShiftIdAndAssignedUserId(shift.getId(), assignedUser.getId())) {
            return;
        }
        assignmentRepository.save(new ShiftAssignment(shift, assignedUser, assignedBy));
    }

    private void synchronizeShiftStatus(Shift shift) {
        long activeAssignments = assignmentRepository.countByShiftIdAndStatus(
                shift.getId(),
                ShiftAssignmentStatus.ASSIGNED
        );

        if (activeAssignments >= shift.getRequiredWorkers()) {
            shift.markFilled();
        } else {
            shift.reopen();
        }
        shiftRepository.save(shift);
    }

    private Shift getShift(Department department, String shiftTypeName, LocalDate date) {
        ShiftType shiftType = shiftTypeRepository
                .findByDepartmentIdAndNameIgnoreCase(department.getId(), shiftTypeName)
                .orElseThrow(() -> new IllegalStateException(
                        "Missing dev shift type " + shiftTypeName + " for department " + department.getName()
                ));

        return shiftRepository
                .findByDepartmentIdAndDateAndShiftTypeId(department.getId(), date, shiftType.getId())
                .orElseThrow(() -> new IllegalStateException(
                        "Missing dev shift " + shiftTypeName + " on " + date
                ));
    }

    private Department getDepartment(String name) {
        return departmentRepository.findByNameIgnoreCase(name)
                .orElseThrow(() -> new IllegalStateException("Missing dev department: " + name));
    }

    private User getUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalStateException("Missing dev user: " + email));
    }
}
