package com.example.shiftplanningtool.initialization;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class InitializationTaskExecutor {

    private final InitializationStateService initializationStateService;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void execute(ApplicationInitializationTask task) {
        if (!task.isEnabled()) {
            log.info("Initialization task {} is disabled", task.key());
            return;
        }

        if (initializationStateService.isCompleted(task.key())) {
            log.debug("Initialization task {} is already completed", task.key());
            return;
        }

        log.info("Running initialization task {}", task.key());
        task.initialize();
        initializationStateService.markCompleted(task.key());
        log.info("Completed initialization task {}", task.key());
    }
}
