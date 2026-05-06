package com.tingbox.security;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static boolean isAdmin(UserPrincipal principal) {
        return principal != null && principal.hasAuthority("ROLE_ADMIN");
    }
}
