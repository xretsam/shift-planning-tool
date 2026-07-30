package com.example.shiftplanningtool.support.base;

import com.example.shiftplanningtool.support.config.FixedClockTestConfig;
import com.example.shiftplanningtool.support.config.PostgresTestContainerConfig;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
@Import(FixedClockTestConfig.class)
public abstract class BaseIntegrationTest extends PostgresTestContainerConfig {
}