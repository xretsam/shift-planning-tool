package com.example.shiftplanningtool.support.base;

import com.example.shiftplanningtool.support.config.FixedClockTestConfig;
import com.example.shiftplanningtool.support.config.PostgresTestContainerConfig;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = {
        "spring.config.import=", "spring.profiles.active=stub-idp", "spring.flyway.enabled=false",
        "app.initialization.default-data-enabled=false", "app.initialization.system-admin-enabled=false",
        "app.initialization.dev-data-enabled=false", "app.initialization.dev-identity-enabled=false",
        "logging.level.root=WARN", "logging.level.org.hibernate.SQL=OFF"
})
@Transactional
@Import(FixedClockTestConfig.class)
public abstract class BaseIntegrationTest extends PostgresTestContainerConfig {
}
