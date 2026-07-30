package com.example.shiftplanningtool.initialization;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.AnnotationAwareOrderComparator;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class AppInitRunner implements ApplicationRunner {

    private final List<ApplicationInitializationTask> initializationTasks;
    private final InitializationTaskExecutor taskExecutor;

    @Override
    public void run(ApplicationArguments args) {
        List<ApplicationInitializationTask> orderedTasks = new ArrayList<>(initializationTasks);
        AnnotationAwareOrderComparator.sort(orderedTasks);
        orderedTasks.forEach(taskExecutor::execute);
    }
}
