package com.example.shiftplanningtool.user;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.security.role.Role;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity()
@Table(name = "\"user\"")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(updatable = false, nullable = false)
    private Long id;

    @Setter
    @NotBlank
    @Size(max = 200)
    @Column(length = 200, nullable = false)
    private String fullName;

    @Setter
    @Size(max = 100)
    @Column(length = 100)
    private String givenName;

    @Setter
    @Size(max = 100)
    @Column(length = 100)
    private String familyName;

    @Setter
    @ManyToOne
    @JoinColumn(nullable = false, referencedColumnName = "id")
    private Department department;

    @Setter
    @Builder.Default
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "user_roles",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id")
    )
    private Set<Role> roles = new HashSet<>();

    @Setter
    @Email
    @NotBlank
    @Size(max = 255)
    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Setter
    @Column(nullable = false, unique = true)
    private Integer personnelId;

    @Setter
    @NotBlank
    @Size(max = 100)
    @Column(length = 100, nullable = false)
    private String jobTitle;

    @Setter
    @Builder.Default
    @Column(nullable = false)
    private Boolean active = true;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Setter
    @Builder.Default
    @Column(length = 10, nullable = false)
    private String preferredLanguage = "en";

    @Setter
    @Column(name = "external_subject", unique = true)
    private String externalSubject;

    @PrePersist
    public void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.active == null) {
            this.active = true;
        }
        if (this.preferredLanguage == null || this.preferredLanguage.isBlank()) {
            this.preferredLanguage = "en";
        }
    }

    public void addRole(Role role) {
        roles.add(role);
    }

    public void removeRole(Role role) {
        roles.remove(role);
    }

    @Override
    public String toString() {
        return "User{" +
                "id=" + id +
                ", fullName='" + fullName + '\'' +
                ", email='" + email + '\'' +
                ", personnelId=" + personnelId +
                ", jobTitle='" + jobTitle + '\'' +
                ", active=" + active +
                ", preferredLanguage='" + preferredLanguage + '\'' +
                ", createdAt=" + createdAt +
                '}';
    }
}



