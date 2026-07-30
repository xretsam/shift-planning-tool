package com.example.shiftplanningtool.initialization.seed.dev;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.shift.ShiftRepository;
import com.example.shiftplanningtool.shift.type.ShiftType;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.LOGISTICS;
import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.OPERATIONS;
import static com.example.shiftplanningtool.initialization.seed.dev.DevShiftTypeSeeder.*;

@Profile("dev-data")
@Component
@RequiredArgsConstructor
public class DevShiftSeeder {

    private final Clock clock;
    private final DepartmentRepository departmentRepository;
    private final ShiftTypeRepository shiftTypeRepository;
    private final ShiftRepository shiftRepository;

    public void seed() {
        LocalDate monday = LocalDate.now(clock)
                .with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));

        Department operations = getDepartment(OPERATIONS);
        Department logistics = getDepartment(LOGISTICS);

        ShiftType morning = getShiftType(operations, MORNING);
        ShiftType evening = getShiftType(operations, EVENING);
        ShiftType day = getShiftType(logistics, DAY);

        for (int offset = 0; offset < 5; offset++) {
            LocalDate date = monday.plusDays(offset);
            upsert(operations, morning, date, 2, "Generated development morning shift");
            upsert(operations, evening, date, 1, "Generated development evening shift");
            upsert(logistics, day, date, 1, "Generated development logistics shift");
        }
    }

    private Shift upsert(
            Department department,
            ShiftType shiftType,
            LocalDate date,
            int requiredWorkers,
            String note
    ) {
        Shift shift = shiftRepository
                .findByDepartmentIdAndDateAndShiftTypeId(
                        department.getId(),
                        date,
                        shiftType.getId()
                )
                .orElseGet(() -> new Shift(department, shiftType, date, requiredWorkers, note));

        shift.changeRequiredWorkers(requiredWorkers);
        shift.changeNote(note);
        if (shift.isDraft()) {
            shift.publish();
        }

        return shiftRepository.save(shift);
    }

    private Department getDepartment(String name) {
        return departmentRepository.findByNameIgnoreCase(name)
                .orElseThrow(() -> new IllegalStateException("Missing dev department: " + name));
    }

    private ShiftType getShiftType(Department department, String name) {
        return shiftTypeRepository.findByDepartmentIdAndNameIgnoreCase(department.getId(), name)
                .orElseThrow(() -> new IllegalStateException(
                        "Missing dev shift type " + name + " for department " + department.getName()
                ));
    }
}
