package com.example.shiftplanningtool.config;

import com.example.shiftplanningtool.time.SchedulingTime;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class TimeConfig {

    @Bean
    public Clock clock() {
        return Clock.system(SchedulingTime.OFFSET);
    }
}
