package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.user.User;
import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(name = "contracts")
public class Contract {

    @EqualsAndHashCode.Include
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(updatable = false, nullable = false)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(nullable = false, updatable = false, referencedColumnName = "id")
    private User user;

    @Setter
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ContractType contractType;

    @Setter
    @Min(1)
    @Max(7)
    @Column(nullable = false)
    private int weeklyDays;

    @Setter
    @Min(1)
    @Max(168)
    @Column(nullable = false)
    private int weeklyHours;

    @Setter
    @Column(nullable = false)
    private LocalDate validFrom;

    @Setter
    @Column(nullable = false)
    private LocalDate validTo;

    @Setter
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ContractStatus status;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Contract(
            User user,
            ContractType contractType,
            int weeklyDays,
            int weeklyHours,
            LocalDate validFrom,
            LocalDate validTo
    ) {
        if (validFrom == null) {
            throw new IllegalArgumentException("validFrom must not be null");
        }
        if (validTo == null) {
            throw new IllegalArgumentException("validTo must not be null");
        }
        if (validTo.isBefore(validFrom)) {
            throw new IllegalArgumentException("validTo must not be before validFrom");
        }

        this.user = user;
        this.contractType = contractType;
        this.weeklyDays = weeklyDays;
        this.weeklyHours = weeklyHours;
        this.validFrom = validFrom;
        this.validTo = validTo;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = ContractStatus.DRAFT;
        }
    }

    public boolean isEffectiveOn(LocalDate date) {
        if (date == null) {
            return false;
        }

        return !date.isBefore(validFrom)
                && !date.isAfter(validTo)
                && status == ContractStatus.ACTIVE;
    }

    public boolean overlaps(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            return false;
        }

        return !validTo.isBefore(from) && !validFrom.isAfter(to);
    }

    public void update(
            ContractType contractType,
            int weeklyDays,
            int weeklyHours,
            LocalDate validFrom,
            LocalDate validTo,
            ContractStatus status
    ) {
        this.contractType = contractType;
        this.weeklyDays = weeklyDays;
        this.weeklyHours = weeklyHours;
        this.validFrom = validFrom;
        this.validTo = validTo;
        this.status = status;
    }

    @Override
    public String toString() {
        return "Contract{" +
                "id=" + id +
                ", userId=" + (user != null ? user.getId() : null) +
                ", contractType=" + contractType +
                ", weeklyDays=" + weeklyDays +
                ", weeklyHours=" + weeklyHours +
                ", validFrom=" + validFrom +
                ", validTo=" + validTo +
                ", status=" + status +
                '}';
    }
}