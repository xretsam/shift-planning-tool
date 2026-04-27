package com.example.shiftplanningtool.user.contract;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ContractRepository extends JpaRepository<Contract, Long>, JpaSpecificationExecutor<Contract> {

    Optional<Contract> findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
            Long userId,
            ContractStatus status,
            LocalDate validFrom,
            LocalDate validTo
    );

    @Query("""
            select c from Contract c
            where c.user.id = :userId
              and c.status = :status
              and c.validTo >= :from
              and c.validFrom <= :to
            """)
    List<Contract> findOverlappingContracts(
            @Param("userId") Long userId,
            @Param("status") ContractStatus status,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    @Query("""
            select c from Contract c
            where c.user.id = :userId
              and c.status = :status
              and c.validTo >= :from
              and c.validFrom <= :to
              and c.id <> :excludedId
            """)
    List<Contract> findOverlappingContractsExcludingId(
            @Param("userId") Long userId,
            @Param("status") ContractStatus status,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            @Param("excludedId") Long excludedId
    );
}