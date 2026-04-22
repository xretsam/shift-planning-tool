package com.example.shiftplanningtool.security.identity.account;

import com.example.shiftplanningtool.security.identity.ExternalIdentity;
import com.example.shiftplanningtool.user.User;

public interface UserIdentityLinkingService {

    User resolveOrBindUser(ExternalIdentity externalIdentity);
}