package com.example.shiftplanningtool.security.identity.account;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserIdentityAccountRepository extends JpaRepository<UserIdentityAccount, Long> {

    Optional<UserIdentityAccount> findByExternalSubject(String externalSubject);

    Optional<UserIdentityAccount> findByUserId(Long userId);

    Optional<UserIdentityAccount> findByIdentityAccountId(String identityAccountId);

    boolean existsByExternalSubject(String externalSubject);
}