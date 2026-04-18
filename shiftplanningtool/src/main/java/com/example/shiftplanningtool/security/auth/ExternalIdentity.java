package com.example.shiftplanningtool.security.auth;

public record ExternalIdentity(
        String subject,
        String email,
        String username
) {}