package com.example.shiftplanningtool.security.identity.account;

import com.example.shiftplanningtool.user.User;
import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(
        name = "user_identity_account",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_user_identity_account_user", columnNames = "user_id"),
                @UniqueConstraint(name = "uk_user_identity_account_external_subject", columnNames = "external_subject"),
                @UniqueConstraint(name = "uk_user_identity_account_identity_account_id", columnNames = "identity_account_id")
        }
)
public class UserIdentityAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    /**
     * Stable external subject used for runtime identity binding.
     * Filled on first successful login/binding.
     */
    @Column(name = "external_subject", unique = true, length = 255)
    private String externalSubject;

    /**
     * External account identifier used by identity provider admin API.
     * Filled after successful provisioning.
     */
    @Column(name = "identity_account_id", unique = true, length = 255)
    private String identityAccountId;

    @Enumerated(EnumType.STRING)
    @Column(name = "provisioning_status", nullable = false, length = 50)
    private IdentityProvisioningStatus provisioningStatus;

    @PrePersist
    public void prePersist() {
        if (this.provisioningStatus == null) {
            this.provisioningStatus = IdentityProvisioningStatus.NOT_PROVISIONED;
        }
    }
}