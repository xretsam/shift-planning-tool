package com.example.shiftplanningtool.user.web;

import com.example.shiftplanningtool.user.dto.ChangePreferredLanguageRequest;
import com.example.shiftplanningtool.user.dto.UserResponse;
import com.example.shiftplanningtool.user.service.CurrentUserProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class CurrentUserController {

    private final CurrentUserProfileService currentUserProfileService;

    @GetMapping
    public UserResponse getMe() {
        return currentUserProfileService.getCurrentUserProfile();
    }

    @PatchMapping("/language")
    public UserResponse changeMyPreferredLanguage(
            @Valid @RequestBody ChangePreferredLanguageRequest request
    ) {
        return currentUserProfileService.changeMyPreferredLanguage(request.getPreferredLanguage());
    }
}