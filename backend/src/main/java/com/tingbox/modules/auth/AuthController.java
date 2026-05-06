package com.tingbox.modules.auth;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.modules.auth.dto.AuthDtos;
import com.tingbox.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AuthDtos.OtpDispatchResponse> register(@Valid @RequestBody AuthDtos.RegisterRequest request) {
        return ApiResponse.created("Registration successful. Verify the OTP to activate the account.", authService.register(request));
    }

    @PostMapping("/verify-otp")
    public ApiResponse<AuthDtos.OtpVerificationResponse> verifyOtp(@Valid @RequestBody AuthDtos.VerifyOtpRequest request) {
        return ApiResponse.ok("OTP verified successfully.", authService.verifyOtp(request));
    }

    @PostMapping("/login")
    public ApiResponse<AuthDtos.AuthSessionResponse> login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return ApiResponse.ok("Login successful.", authService.login(request));
    }

    @PostMapping("/forgot-password")
    public ApiResponse<AuthDtos.OtpDispatchResponse> forgotPassword(@Valid @RequestBody AuthDtos.ForgotPasswordRequest request) {
        return ApiResponse.ok("If the email exists, a reset OTP has been generated.", authService.forgotPassword(request));
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody AuthDtos.ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ApiResponse.ok("Password reset successful.", null);
    }

    @PostMapping("/activate")
    public ApiResponse<AuthDtos.OtpDispatchResponse> activate(@Valid @RequestBody AuthDtos.ActivateRequest request) {
        return ApiResponse.ok("Account activated successfully.", authService.activate(request));
    }

    @PostMapping("/change-password")
    public ApiResponse<Void> changePassword(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody AuthDtos.ChangePasswordRequest request
    ) {
        authService.changePassword(principal, request);
        return ApiResponse.ok("Password changed successfully.", null);
    }
}
