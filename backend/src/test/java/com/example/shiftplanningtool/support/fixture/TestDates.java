package com.example.shiftplanningtool.support.fixture;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class TestDates {

    public static final LocalDate JULY_8_2025 = LocalDate.of(2025, 7, 8);
    public static final LocalDate JULY_9_2025 = LocalDate.of(2025, 7, 9);
    public static final LocalDate JULY_10_2025 = LocalDate.of(2025, 7, 10);

    public static final LocalDateTime JULY_8_2025_10_00 = LocalDateTime.of(2025, 7, 8, 10, 0);
    public static final LocalDateTime JULY_8_2025_18_00 = LocalDateTime.of(2025, 7, 8, 18, 0);

    public static final LocalTime MORNING_START = LocalTime.of(8, 0);
    public static final LocalTime EVENING_START = LocalTime.of(16, 0);

    private TestDates() {
    }
}