package com.example.shiftplanningtool.security.identity;

import com.example.shiftplanningtool.security.auth.ExternalIdentity;
import com.example.shiftplanningtool.user.User;

public interface UserIdentityLinkingService {

    User resolveOrBindUser(ExternalIdentity externalIdentity);
}