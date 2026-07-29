package com.example.shiftplanningtool.initialization;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationInitializationRepository
        extends JpaRepository<ApplicationInitialization, String> {
}