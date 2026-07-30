package com.example.shiftplanningtool.initialization;

/**
 * A versioned initialization unit executed once after Flyway and JPA startup.
 * Implementations should still be idempotent so a failed or manually reset
 * initialization can be safely retried.
 */
public interface ApplicationInitializationTask {

    String key();

    boolean isEnabled();

    void initialize();
}
