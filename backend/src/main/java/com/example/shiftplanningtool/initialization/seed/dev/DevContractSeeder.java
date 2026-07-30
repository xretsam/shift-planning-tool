package com.example.shiftplanningtool.initialization.seed.dev;

import com.example.shiftplanningtool.user.User;
import com.example.shiftplanningtool.user.UserRepository;
import com.example.shiftplanningtool.user.contract.Contract;
import com.example.shiftplanningtool.user.contract.ContractRepository;
import com.example.shiftplanningtool.user.contract.ContractStatus;
import com.example.shiftplanningtool.user.contract.ContractType;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

import static com.example.shiftplanningtool.initialization.seed.dev.DevUserSeeder.*;

@Profile("dev-data")
@Component
@RequiredArgsConstructor
public class DevContractSeeder {

    private static final LocalDate VALID_FROM = LocalDate.of(2025, 1, 1);
    private static final LocalDate VALID_TO = LocalDate.of(2035, 12, 31);

    private final UserRepository userRepository;
    private final ContractRepository contractRepository;

    public void seed() {
        upsert(OPERATIONS_HEAD_EMAIL, ContractType.FULL_TIME, 5, 40);
        upsert(OPERATIONS_ALICE_EMAIL, ContractType.FULL_TIME, 5, 40);
        upsert(OPERATIONS_BOB_EMAIL, ContractType.PART_TIME, 4, 32);
        upsert(LOGISTICS_HEAD_EMAIL, ContractType.FULL_TIME, 5, 40);
        upsert(LOGISTICS_CAROL_EMAIL, ContractType.FULL_TIME, 5, 40);
    }

    private void upsert(String email, ContractType type, int weeklyDays, int weeklyHours) {
        User user = getUser(email);

        Contract contract = contractRepository
                .findFirstByUserIdAndStatusAndValidFromLessThanEqualAndValidToGreaterThanEqual(
                        user.getId(),
                        ContractStatus.ACTIVE,
                        VALID_FROM,
                        VALID_TO
                )
                .orElseGet(() -> new Contract(
                        user,
                        type,
                        weeklyDays,
                        weeklyHours,
                        VALID_FROM,
                        VALID_TO
                ));

        contract.update(
                type,
                weeklyDays,
                weeklyHours,
                VALID_FROM,
                VALID_TO,
                ContractStatus.ACTIVE
        );
        contractRepository.save(contract);
    }

    private User getUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalStateException("Missing dev user: " + email));
    }
}
