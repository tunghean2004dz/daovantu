package com.tingbox.modules.user.service;

import java.util.Set;

public final class PermissionCatalog {

    public static final String USER_PROFILE_READ = "USER_PROFILE_READ";
    public static final String USER_PROFILE_UPDATE = "USER_PROFILE_UPDATE";
    public static final String CUSTOMER_MANAGE = "CUSTOMER_MANAGE";
    public static final String CUSTOMER_ACTIVITY_READ = "CUSTOMER_ACTIVITY_READ";
    public static final String PROVIDER_MANAGE = "PROVIDER_MANAGE";
    public static final String LOCATION_MANAGE = "LOCATION_MANAGE";
    public static final String TRIP_READ = "TRIP_READ";
    public static final String TRIP_MANAGE = "TRIP_MANAGE";
    public static final String ROLE_MANAGE = "ROLE_MANAGE";
    public static final String AUDIT_READ = "AUDIT_READ";

    private PermissionCatalog() {
    }

    public static Set<String> all() {
        return Set.of(
            USER_PROFILE_READ,
            USER_PROFILE_UPDATE,
            CUSTOMER_MANAGE,
            CUSTOMER_ACTIVITY_READ,
            PROVIDER_MANAGE,
            LOCATION_MANAGE,
            TRIP_READ,
            TRIP_MANAGE,
            ROLE_MANAGE,
            AUDIT_READ
        );
    }
}
