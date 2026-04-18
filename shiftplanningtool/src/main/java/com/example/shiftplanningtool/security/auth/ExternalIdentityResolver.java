package com.example.shiftplanningtool.security.auth;

public interface ExternalIdentityResolver {

    ExternalIdentity resolveCurrentIdentity();
}