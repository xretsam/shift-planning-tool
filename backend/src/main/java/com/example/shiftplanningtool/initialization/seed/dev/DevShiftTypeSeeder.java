package com.example.shiftplanningtool.initialization.seed.dev;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.department.DepartmentRepository;
import com.example.shiftplanningtool.shift.type.ShiftType;
import com.example.shiftplanningtool.shift.type.ShiftTypeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalTime;

import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.LOGISTICS;
import static com.example.shiftplanningtool.initialization.seed.dev.DevDepartmentSeeder.OPERATIONS;

@Profile("dev-data")
@Component
@RequiredArgsConstructor
public class DevShiftTypeSeeder {

    public static final String MORNING = "Morning";
    public static final String EVENING = "Evening";
    public static final String NIGHT = "Night";
    public static final String DAY = "Day";
    public static final String LATE = "Late";

    private final DepartmentRepository departmentRepository;
    private final ShiftTypeRepository shiftTypeRepository;

    public void seed() {
        Department operations = getDepartment(OPERATIONS);
        Department logistics = getDepartment(LOGISTICS);

        upsert(operations, MORNING, "Morning operations shift", "#F5A623", LocalTime.of(6, 0), 480);
        upsert(operations, EVENING, "Evening operations shift", "#4A90E2", LocalTime.of(14, 0), 480);
        upsert(operations, NIGHT, "Night operations shift", "#7B61FF", LocalTime.of(22, 0), 480);

        upsert(logistics, DAY, "Day logistics shift", "#50E3C2", LocalTime.of(8, 0), 480);
        upsert(logistics, LATE, "Late logistics shift", "#B8E986", LocalTime.of(16, 0), 480);
    }

    private void upsert(
            Department department,
            String name,
            String description,
            String colorCode,
            LocalTime startTime,
            int durationMinutes
    ) {
        ShiftType shiftType = shiftTypeRepository
                .findByDepartmentIdAndNameIgnoreCase(department.getId(), name)
                .orElseGet(() -> new ShiftType(
                        department,
                        name,
                        description,
                        colorCode,
                        startTime,
                        durationMinutes
                ));

        shiftType.setName(name);
        shiftType.setDescription(description);
        shiftType.setColorCode(colorCode);
        shiftType.setStartTime(startTime);
        shiftType.setDurationMinutes(durationMinutes);
        shiftType.setActive(true);
        shiftTypeRepository.save(shiftType);
    }

    private Department getDepartment(String name) {
        return departmentRepository.findByNameIgnoreCase(name)
                .orElseThrow(() -> new IllegalStateException("Missing dev department: " + name));
    }
}
