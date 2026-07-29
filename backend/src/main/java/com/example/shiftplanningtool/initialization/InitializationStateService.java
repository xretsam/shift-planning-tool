package com.example.shiftplanningtool.initialization;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class InitializationStateService {

    private final ApplicationInitializationRepository repository;

    public boolean isCompleted(String name) {
        return repository.existsById(name);
    }

    public void markCompleted(String name) {
        if (repository.existsById(name)) {
            return;
        }

        ApplicationInitialization marker = new ApplicationInitialization();
        marker.setName(name);
        marker.setCompletedAt(LocalDateTime.now());

        repository.save(marker);
    }
}