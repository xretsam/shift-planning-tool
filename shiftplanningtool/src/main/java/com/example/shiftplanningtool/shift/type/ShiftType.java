package com.example.shiftplanningtool.shift.type;

import com.example.shiftplanningtool.department.Department;
import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.time.LocalTime;

@Getter
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(
        name = "shift_types",
        uniqueConstraints = @UniqueConstraint(columnNames = {"department_id", "name"})
)
public class ShiftType {

    @EqualsAndHashCode.Include
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(updatable = false, nullable = false)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(nullable = false, referencedColumnName = "id")
    private Department department;

    @Setter
    @Column(nullable = false, length = 100)
    private String name;

    @Setter
    @Column(length = 255)
    private String description;

    @Setter
    @Column(length = 20)
    private String colorCode;

    @Setter
    @Column(nullable = false)
    private LocalTime startTime;

    @Setter
    @Column(nullable = false)
    private Integer durationMinutes;

    @Setter
    @Column(nullable = false)
    private Boolean active = true;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public ShiftType(
            Department department,
            String name,
            String description,
            String colorCode,
            LocalTime startTime,
            Integer durationMinutes
    ) {
        this.department = department;
        this.name = name;
        this.description = description;
        this.colorCode = colorCode;
        this.startTime = startTime;
        this.durationMinutes = durationMinutes;
        this.active = true;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.active == null) {
            this.active = true;
        }
    }
}