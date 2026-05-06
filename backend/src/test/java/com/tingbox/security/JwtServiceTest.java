package com.tingbox.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    @Test
    void generatesTokenWithExpectedClaims() {
        JwtService jwtService = new JwtService(new JwtProperties(
            "bXktdmluZy1sb25nLXRpbmctYm94LXNlY3JldC1rZXktZm9yLWRldi1vbmx5LTEyMzQ1Njc4OTA=",
            60,
            7
        ));
        UUID userId = UUID.randomUUID();
        UserPrincipal principal = UserPrincipal.of(
            userId,
            "user@tingbox.local",
            "Demo User",
            "hashed-password",
            "ACTIVE",
            List.of("ROLE_USER", "TRIP_READ")
        );

        String token = jwtService.generateAccessToken(principal);

        assertThat(token).isNotBlank();
        assertThat(jwtService.extractUsername(token)).isEqualTo("user@tingbox.local");
        assertThat(jwtService.extractUserId(token)).isEqualTo(userId);
        assertThat(jwtService.extractRoles(token)).contains("ROLE_USER", "TRIP_READ");
        assertThat(jwtService.isTokenValid(token, principal)).isTrue();
    }
}
