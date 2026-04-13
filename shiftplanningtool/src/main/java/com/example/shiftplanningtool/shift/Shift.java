package com.example.shiftplanningtool.shift;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.shift.type.ShiftType;
import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Getter
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(
        name = "shifts",
        uniqueConstraints = @UniqueConstraint(columnNames = {"department_id", "date", "shift_type_id"})
)
public class Shift {

    @EqualsAndHashCode.Include
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(updatable = false, nullable = false)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(nullable = false, referencedColumnName = "id")
    private Department department;

    @ManyToOne(optional = false)
    @JoinColumn(nullable = false, referencedColumnName = "id")
    private ShiftType shiftType;

    @Column(nullable = false, length = 100)
    private String shiftTypeName;

    @Column(length = 255)
    private String shiftTypeDescription;

    @Column(length = 20)
    private String colorCode;

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private Integer durationMinutes;

    @Column(nullable = false)
    private LocalDate date;

    @Column(nullable = false)
    private Integer requiredWorkers;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ShiftStatus status;

    @Column(length = 500)
    private String note;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Shift(
            Department department,
            ShiftType shiftType,
            LocalDate date,
            Integer requiredWorkers,
            String note
    ) {
        this.department = department;
        this.shiftType = shiftType;
        applyShiftTypeSnapshot(shiftType);

        this.date = date;
        this.requiredWorkers = requiredWorkers;
        this.note = note;
        this.status = ShiftStatus.DRAFT;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = ShiftStatus.DRAFT;
        }
    }

    public LocalDateTime getStartDateTime() {
        return date.atTime(startTime);
    }

    public LocalDateTime getEndDateTime() {
        return getStartDateTime().plusMinutes(durationMinutes);
    }

    public boolean hasStarted(LocalDateTime now) {
        return !getStartDateTime().isAfter(now);
    }

    public boolean isCancelled() {
        return this.status == ShiftStatus.CANCELLED;
    }

    public boolean isDraft() {
        return this.status == ShiftStatus.DRAFT;
    }

    public void changeDate(LocalDate date) {
        this.date = date;
    }

    public void changeRequiredWorkers(Integer requiredWorkers) {
        this.requiredWorkers = requiredWorkers;
    }

    public void changeNote(String note) {
        this.note = note;
    }

    public void changeShiftType(ShiftType shiftType) {
        this.shiftType = shiftType;
        applyShiftTypeSnapshot(shiftType);
    }

    public void publish() {
        this.status = ShiftStatus.OPEN;
    }

    public void cancel() {
        this.status = ShiftStatus.CANCELLED;
    }

    public void markFilled() {
        this.status = ShiftStatus.FILLED;
    }

    public void reopen() {
        this.status = ShiftStatus.OPEN;
    }

    private void applyShiftTypeSnapshot(ShiftType shiftType) {
        this.shiftTypeName = shiftType.getName();
        this.shiftTypeDescription = shiftType.getDescription();
        this.colorCode = shiftType.getColorCode();
        this.startTime = shiftType.getStartTime();
        this.durationMinutes = shiftType.getDurationMinutes();
    }
}