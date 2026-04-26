package com.example.shiftplanningtool.security.identity.provider.stub;

import lombok.Getter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

@Getter
public class DevAuthenticationToken extends AbstractAuthenticationToken {

    private final String subject;
    private final String email;
    private final String username;

    public DevAuthenticationToken(String subject, String email, String username) {
        super(List.of(new SimpleGrantedAuthority("DEV_USER")));
        this.subject = subject;
        this.email = email;
        this.username = username;
        setAuthenticated(true);
    }

    @Override
    public Object getCredentials() {
        return "";
    }

    @Override
    public Object getPrincipal() {
        return username;
    }

}