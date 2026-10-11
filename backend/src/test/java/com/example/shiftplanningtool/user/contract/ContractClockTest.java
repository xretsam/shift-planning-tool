package com.example.shiftplanningtool.user.contract;

import com.example.shiftplanningtool.security.auth.AuthorizationService;
import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ContractClockTest {

    @Test
    void defaultActiveContractDateUsesSchedulingClockAndExplicitDateIsPreserved() {
        var contracts = mock(ContractRepository.class);
        var users = mock(UserRepository.class);
        var authorization = mock(AuthorizationService.class);
        var policy = mock(ContractAccessPolicy.class);
        var mapper = mock(ContractMapper.class);
        var user = User.builder().id(1L).build();
        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(contracts.findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(anyLong(), any(), any(), any()))
                .thenReturn(Optional.of(mock(Contract.class)));
        var clock = Clock.fixed(Instant.parse("2026-10-11T23:30:00Z"), ZoneOffset.UTC);
        var service = new ContractService(contracts, users, mapper, event -> {}, authorization, policy, clock);
        service.getActiveContract(1L, null);
        var utcDate = LocalDate.of(2026, 10, 11);
        verify(contracts).findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(1L, ContractStatus.ACTIVE, utcDate, utcDate);
        var explicitDate = utcDate.plusDays(1);
        service.getActiveContract(1L, explicitDate);
        verify(contracts).findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(1L, ContractStatus.ACTIVE, explicitDate, explicitDate);
    }
}
