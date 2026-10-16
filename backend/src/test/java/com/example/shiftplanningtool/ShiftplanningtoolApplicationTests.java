package com.example.shiftplanningtool;

import com.example.shiftplanningtool.support.config.PostgresTestContainerConfig;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "spring.config.import=", "spring.profiles.active=stub-idp", "spring.flyway.enabled=false",
        "app.initialization.default-data-enabled=false", "app.initialization.system-admin-enabled=false",
        "app.initialization.dev-data-enabled=false", "app.initialization.dev-identity-enabled=false",
        "logging.level.root=WARN", "logging.level.org.hibernate.SQL=OFF"
})
class ShiftplanningtoolApplicationTests extends PostgresTestContainerConfig {

    @Test
    void contextLoads() {
    }

}
