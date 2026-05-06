package com.tingbox.security;

import com.tingbox.modules.user.domain.User;
import com.tingbox.modules.user.repository.UserRepository;
import java.util.LinkedHashSet;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(username)
            .orElseThrow(() -> new UsernameNotFoundException("User not found."));
        LinkedHashSet<String> authorities = new LinkedHashSet<>();
        user.getRoles().forEach(role -> {
            authorities.add(role.getCode());
            role.getPermissions().forEach(permission -> authorities.add(permission.getCode()));
        });

        return UserPrincipal.of(
            user.getId(),
            user.getEmail(),
            user.getFullName(),
            user.getPasswordHash(),
            user.getStatus().name(),
            authorities
        );
    }
}
