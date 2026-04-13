package com.example.shiftplanningtool.shift.assignment;

import com.example.shiftplanningtool.shift.Shift;
import com.example.shiftplanningtool.user.User;
import jakarta.persistence.*;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(
        name = "shift_assignments",
        uniqueConstraints = @UniqueConstraint(columnNames = {"shift_id", "assigned_user_id"})
)
public class ShiftAssignment {

    @EqualsAndHashCode.Include
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(updatable = false, nullable = false)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "shift_id", nullable = false, referencedColumnName = "id")
    private Shift shift;

    @Setter
    @ManyToOne(optional = false)
    @JoinColumn(name = "assigned_user_id", nullable = false, referencedColumnName = "id")
    private User assignedUser;

    @Setter
    @ManyToOne(optional = false)
    @JoinColumn(name = "assigned_by_user_id", nullable = false, referencedColumnName = "id")
    private User assignedBy;

    @Setter
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ShiftAssignmentStatus status;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public ShiftAssignment(
            Shift shift,
            User assignedUser,
            User assignedBy
    ) {
        this.shift = shift;
        this.assignedUser = assignedUser;
        this.assignedBy = assignedBy;
        this.status = ShiftAssignmentStatus.ASSIGNED;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = ShiftAssignmentStatus.ASSIGNED;
        }
    }

    public void decline() {
        this.status = ShiftAssignmentStatus.DECLINED;
    }

    public void cancel() {
        this.status = ShiftAssignmentStatus.CANCELLED;
    }

    public boolean isActive() {
        return this.status == ShiftAssignmentStatus.ASSIGNED;
    }
}