package com.example.shiftplanningtool.initialization;

import com.example.shiftplanningtool.initialization.seed.defaults.DefaultDataInitializer;
import com.example.shiftplanningtool.initialization.seed.dev.DevDataInitializer;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class AppInitRunner implements ApplicationRunner {

    private static final String DEFAULT_DATA_INITIALIZED = "DEFAULT_DATA_INITIALIZED";
    private final InitializationStateService initializationStateService;

    private final DefaultDataInitializer defaultDataInitializer;
    private final DevDataInitializer devDataInitializer;

    private final SystemAdminInitializer systemAdminInit;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!initializationStateService.isCompleted(DEFAULT_DATA_INITIALIZED)) {
            systemAdminInit.initialize();
            defaultDataInitializer.initialize();
            initializationStateService.markCompleted(DEFAULT_DATA_INITIALIZED);
        }
        devDataInitializer.initialize();
    }
}