package com.tingbox.security;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import lombok.Builder;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

@Builder
public record UserPrincipal(
    UUID userId,
    String email,
    String fullName,
    String password,
    String status,
    List<GrantedAuthority> authorities
) implements UserDetails {

    public static UserPrincipal of(UUID userId, String email, String fullName, String password, String status, Collection<String> authorities) {
        return UserPrincipal.builder()
            .userId(userId)
            .email(email)
            .fullName(fullName)
            .password(password)
            .status(status)
            .authorities(authorities.stream().distinct().map(SimpleGrantedAuthority::new).map(GrantedAuthority.class::cast).toList())
            .build();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return "ACTIVE".equals(status) || "PENDING".equals(status);
    }

    public boolean hasAuthority(String authority) {
        return authorities.stream().anyMatch(item -> item.getAuthority().equals(authority));
    }
}
