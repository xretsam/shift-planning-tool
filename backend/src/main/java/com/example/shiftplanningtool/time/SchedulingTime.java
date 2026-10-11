package com.example.shiftplanningtool.time;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/** Scheduling dates and wall times are defined in UTC, never in the server's local zone. */
public final class SchedulingTime {

    public static final String TIME_ZONE = "UTC";
    public static final ZoneOffset OFFSET = ZoneOffset.UTC;

    private SchedulingTime() {
    }

    public static OffsetDateTime toResponse(LocalDateTime value) {
        return value == null ? null : value.atOffset(OFFSET);
    }
}
