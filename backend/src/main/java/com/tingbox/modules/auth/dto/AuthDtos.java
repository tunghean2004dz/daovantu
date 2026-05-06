package com.tingbox.modules.auth.dto;

import com.tingbox.modules.user.domain.OtpType;
import com.tingbox.modules.user.dto.UserDtos;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
        @NotBlank @Size(max = 255) String fullName,
        @Email @NotBlank String email,
        @Size(max = 30) String phone,
        @NotBlank @Size(min = 8, max = 100) String password
    ) {
    }

    public record LoginRequest(
        @Email @NotBlank String email,
        @NotBlank String password
    ) {
    }

    public record VerifyOtpRequest(
        @Email @NotBlank String email,
        @NotBlank @Size(min = 4, max = 10) String otpCode,
        @NotNull OtpType type
    ) {
    }

    public record ActivateRequest(
        @Email @NotBlank String email,
        @NotBlank @Size(min = 4, max = 10) String otpCode
    ) {
    }

    public record ForgotPasswordRequest(
        @Email @NotBlank String email
    ) {
    }

    public record ResetPasswordRequest(
        @Email @NotBlank String email,
        @NotBlank @Size(min = 4, max = 10) String otpCode,
        @NotBlank @Size(min = 8, max = 100) String newPassword
    ) {
    }

    public record ChangePasswordRequest(
        @NotBlank String currentPassword,
        @NotBlank @Size(min = 8, max = 100) String newPassword
    ) {
    }

    public record TokenPairResponse(
        String accessToken,
        String refreshToken,
        Instant accessTokenExpiresAt,
        Instant refreshTokenExpiresAt
    ) {
    }

    public record AuthSessionResponse(
        TokenPairResponse tokens,
        UserDtos.UserProfileResponse user
    ) {
    }

    public record OtpDispatchResponse(
        String email,
        String purpose,
        Instant expiresAt,
        String debugOtp
    ) {
    }

    public record OtpVerificationResponse(
        String email,
        OtpType type,
        boolean valid,
        Instant expiresAt
    ) {
    }
}
