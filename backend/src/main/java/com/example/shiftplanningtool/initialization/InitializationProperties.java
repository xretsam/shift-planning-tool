package com.example.shiftplanningtool.initialization;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "app.initialization")
public class InitializationProperties {

    private boolean defaultDataEnabled = true;
    private boolean systemAdminEnabled = false;
    private boolean devDataEnabled = false;
    private boolean devIdentityEnabled = false;
    private String administrationDepartmentName = "Administration";
    private SystemAdmin systemAdmin = new SystemAdmin();

    @Getter
    @Setter
    public static class SystemAdmin {
        private String email = "admin@spt.local";
        private String fullName = "System Administrator";
        private String givenName = "System";
        private String familyName = "Administrator";
        private String jobTitle = "System Administrator";
        private Integer personnelId = 1000;
        private String preferredLanguage = "en";
        private String externalSubject;
    }
}
