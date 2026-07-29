package com.example.shiftplanningtool.initialization;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "application_initialization")
@Getter
@Setter
public class ApplicationInitialization {

    @Id
    @Column(length = 100)
    private String name;

    @Column(name = "completed_at", nullable = false)
    private LocalDateTime completedAt;
}