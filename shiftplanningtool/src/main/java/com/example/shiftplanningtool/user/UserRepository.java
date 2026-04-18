package com.example.shiftplanningtool.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByPersonnelId(Integer personnelId);
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByDepartmentId(Long departmentId);
    Optional<User> findByExternalSubject(String externalSubject);

    boolean existsByExternalSubject(String externalSubject);
}