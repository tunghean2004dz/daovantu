package com.tingbox.modules.auth;

import com.tingbox.common.exception.ExceptionFactory;
import com.tingbox.config.OtpProperties;
import com.tingbox.modules.auth.dto.AuthDtos;
import com.tingbox.modules.notification.NotificationEventPublisher;
import com.tingbox.modules.user.domain.OtpToken;
import com.tingbox.modules.user.domain.OtpType;
import com.tingbox.modules.user.domain.RefreshToken;
import com.tingbox.modules.user.domain.Role;
import com.tingbox.modules.user.domain.User;
import com.tingbox.modules.user.domain.UserStatus;
import com.tingbox.modules.user.repository.OtpTokenRepository;
import com.tingbox.modules.user.repository.RefreshTokenRepository;
import com.tingbox.modules.user.repository.RoleRepository;
import com.tingbox.modules.user.repository.UserRepository;
import com.tingbox.modules.user.service.UserService;
import com.tingbox.security.JwtProperties;
import com.tingbox.security.JwtService;
import com.tingbox.security.UserPrincipal;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

    private final SecureRandom secureRandom = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final OtpTokenRepository otpTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;
    private final OtpProperties otpProperties;
    private final UserService userService;
    private final NotificationEventPublisher notificationEventPublisher;

    @Transactional
    public AuthDtos.OtpDispatchResponse register(AuthDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ExceptionFactory.conflict("Email is already registered.");
        }

        Role userRole = roleRepository.findByCode("ROLE_USER")
            .orElseThrow(() -> ExceptionFactory.notFound("Default user role is not configured."));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(normalize(request.phone()));
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setStatus(UserStatus.PENDING);
        user.setRoles(new LinkedHashSet<>(List.of(userRole)));
        userRepository.save(user);

        OtpToken otp = issueOtp(user, OtpType.ACCOUNT_ACTIVATION);
        notificationEventPublisher.publishOtp(user.getEmail(), OtpType.ACCOUNT_ACTIVATION, otp.getOtpCode(), otp.getExpiredAt());
        return new AuthDtos.OtpDispatchResponse(user.getEmail(), "ACCOUNT_ACTIVATION", otp.getExpiredAt(), exposedOtp(otp));
    }

    public AuthDtos.OtpVerificationResponse verifyOtp(AuthDtos.VerifyOtpRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
            .orElseThrow(() -> ExceptionFactory.badRequest("OTP is invalid or expired."));
        OtpToken otp = resolveOtp(user, request.type(), request.otpCode());
        return new AuthDtos.OtpVerificationResponse(user.getEmail(), request.type(), true, otp.getExpiredAt());
    }

    @Transactional
    public AuthDtos.OtpDispatchResponse activate(AuthDtos.ActivateRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
            .orElseThrow(() -> ExceptionFactory.badRequest("Activation request is invalid."));
        OtpToken otp = resolveOtp(user, OtpType.ACCOUNT_ACTIVATION, request.otpCode());
        otp.setUsed(true);
        user.setStatus(UserStatus.ACTIVE);
        return new AuthDtos.OtpDispatchResponse(user.getEmail(), "ACCOUNT_ACTIVATION", otp.getExpiredAt(), null);
    }

    public AuthDtos.AuthSessionResponse login(AuthDtos.LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(normalizedEmail, request.password()));
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> ExceptionFactory.unauthorized("Invalid email or password."));
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw ExceptionFactory.badRequest("Account is not active. Please verify the OTP first.");
        }
        return createSession(user);
    }

    @Transactional
    public AuthDtos.OtpDispatchResponse forgotPassword(AuthDtos.ForgotPasswordRequest request) {
        Optional<User> user = userRepository.findByEmailIgnoreCase(request.email());
        if (user.isEmpty()) {
            return new AuthDtos.OtpDispatchResponse(request.email().trim().toLowerCase(Locale.ROOT), "PASSWORD_RESET", Instant.now().plus(otpProperties.ttlMinutes(), ChronoUnit.MINUTES), null);
        }
        OtpToken otp = issueOtp(user.get(), OtpType.PASSWORD_RESET);
        notificationEventPublisher.publishOtp(user.get().getEmail(), OtpType.PASSWORD_RESET, otp.getOtpCode(), otp.getExpiredAt());
        return new AuthDtos.OtpDispatchResponse(user.get().getEmail(), "PASSWORD_RESET", otp.getExpiredAt(), exposedOtp(otp));
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
            .orElseThrow(() -> ExceptionFactory.badRequest("Password reset request is invalid."));
        OtpToken otp = resolveOtp(user, OtpType.PASSWORD_RESET, request.otpCode());
        otp.setUsed(true);
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        revokeRefreshTokens(user);
    }

    @Transactional
    public void changePassword(UserPrincipal principal, AuthDtos.ChangePasswordRequest request) {
        User user = userRepository.findById(principal.userId())
            .orElseThrow(() -> ExceptionFactory.notFound("User account was not found."));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ExceptionFactory.badRequest("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        revokeRefreshTokens(user);
    }

    private AuthDtos.AuthSessionResponse createSession(User user) {
        Set<String> authorities = new LinkedHashSet<>();
        user.getRoles().forEach(role -> {
            authorities.add(role.getCode());
            role.getPermissions().forEach(permission -> authorities.add(permission.getCode()));
        });
        UserPrincipal principal = UserPrincipal.of(
            user.getId(),
            user.getEmail(),
            user.getFullName(),
            user.getPasswordHash(),
            user.getStatus().name(),
            authorities
        );
        String accessToken = jwtService.generateAccessToken(principal);
        Instant accessExpiry = Instant.now().plus(jwtProperties.accessTokenMinutes(), ChronoUnit.MINUTES);
        Instant refreshExpiry = Instant.now().plus(jwtProperties.refreshTokenDays(), ChronoUnit.DAYS);
        String refreshTokenValue = UUID.randomUUID().toString();

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setToken(refreshTokenValue);
        refreshToken.setExpiredAt(refreshExpiry);
        refreshToken.setRevoked(false);
        refreshTokenRepository.save(refreshToken);
        refreshTokenRepository.deleteByExpiredAtBefore(Instant.now().minus(1, ChronoUnit.DAYS));

        return new AuthDtos.AuthSessionResponse(
            new AuthDtos.TokenPairResponse(accessToken, refreshTokenValue, accessExpiry, refreshExpiry),
            userService.toProfile(userRepository.findWithRolesById(user.getId()).orElse(user))
        );
    }

    private OtpToken issueOtp(User user, OtpType type) {
        otpTokenRepository.findByUserIdAndTypeAndUsedFalse(user.getId(), type)
            .forEach(existing -> existing.setUsed(true));

        OtpToken token = new OtpToken();
        token.setUser(user);
        token.setType(type);
        token.setOtpCode(String.format("%06d", secureRandom.nextInt(1_000_000)));
        token.setExpiredAt(Instant.now().plus(otpProperties.ttlMinutes(), ChronoUnit.MINUTES));
        token.setUsed(false);
        return otpTokenRepository.save(token);
    }

    private OtpToken resolveOtp(User user, OtpType type, String code) {
        OtpToken otp = otpTokenRepository.findFirstByUserIdAndTypeAndOtpCodeAndUsedFalseOrderByCreatedAtDesc(user.getId(), type, code)
            .orElseThrow(() -> ExceptionFactory.badRequest("OTP is invalid or expired."));
        if (otp.getExpiredAt().isBefore(Instant.now())) {
            throw ExceptionFactory.badRequest("OTP is invalid or expired.");
        }
        return otp;
    }

    private void revokeRefreshTokens(User user) {
        refreshTokenRepository.findByUserIdAndRevokedFalse(user.getId()).forEach(token -> token.setRevoked(true));
    }

    private String exposedOtp(OtpToken token) {
        return otpProperties.exposeInResponse() ? token.getOtpCode() : null;
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
