package com.example.shiftplanningtool.security.identity.provider.stub;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@Profile("dev-stub-idp")
public class DevAuthenticationFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String subject = request.getHeader("X-Dev-Subject");
        String email = request.getHeader("X-Dev-Email");
        String username = request.getHeader("X-Dev-Username");

        if (!isBlank(subject) && !isBlank(email)) {
            SecurityContextHolder.getContext().setAuthentication(
                    new DevAuthenticationToken(
                            subject.trim(),
                            email.trim().toLowerCase(),
                            isBlank(username) ? email.trim().toLowerCase() : username.trim()
                    )
            );
        }

        filterChain.doFilter(request, response);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}