package com.example.shiftplanningtool.security.identity;

public record ExternalIdentity(
        String subject,
        String email,
        String username
) {}