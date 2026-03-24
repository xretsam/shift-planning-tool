package com.example.shiftplanningtool.user;

import com.example.shiftplanningtool.department.Department;
import com.example.shiftplanningtool.security.role.Role;
import jakarta.persistence.*;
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
@Entity()
@Table(name = "\"user\"")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(updatable = false, nullable = false)
    private Long id;

    @NotBlank
    @Size(max = 200)
    @Column(length = 200, nullable = false)
    private String fullName;

    @Size(max = 100)
    @Column(length = 100)
    private String givenName;

    @Size(max = 100)
    @Column(length = 100)
    private String familyName;

    @Setter
    @ManyToOne
    @JoinColumn(nullable = false, referencedColumnName = "id")
    private Department department;

    @Setter
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "user_roles",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id")
    )
    private Set<Role> roles = new HashSet<>();

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, unique = true)
    private Integer personnelId;
    @Setter
    @Column(length = 100, nullable = false)
    private String jobTitle;

    @Setter
    private Boolean active;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Setter
    @Column(length = 10, nullable = false)
    private String preferredLanguage = "en";

    @Override
    public String toString() {
        return "User{" +
                "id=" + id +
                ", fullName='" + fullName + '\'' +
                ", givenName='" + givenName + '\'' +
                ", familyName='" + familyName + '\'' +
                ", department=" + department +
                ", roles=" + roles.stream().map(Role::getName).collect(Collectors.joining(", ")) +
                ", email='" + email + '\'' +
                ", personnelId=" + personnelId +
                ", jobTitle='" + jobTitle + '\'' +
                ", active=" + active +
                ", createdAt=" + createdAt +
                '}';
    }

    public void addRole(Role role) {
        roles.add(role);
    }

    public void removeRole(Role role) {
        roles.remove(role);
    }
}



