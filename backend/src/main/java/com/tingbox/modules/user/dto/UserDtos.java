package com.tingbox.modules.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {
    }

    public record PermissionResponse(
        String code,
        String name
    ) {
    }

    public record RoleRequest(
        @NotBlank String code,
        @NotBlank String name,
        String description,
        @NotEmpty Set<String> permissionCodes
    ) {
    }

    public record RoleResponse(
        UUID id,
        String code,
        String name,
        String description,
        List<PermissionResponse> permissions,
        Instant createdAt
    ) {
    }

    public record AssignRolesRequest(
        @NotEmpty Set<String> roleCodes
    ) {
    }

    public record UserProfileResponse(
        UUID id,
        String fullName,
        String email,
        String phone,
        String status,
        List<String> roles,
        List<String> permissions,
        Instant createdAt,
        Instant updatedAt
    ) {
    }

    public record UpdateUserProfileRequest(
        @NotBlank @Size(max = 255) String fullName,
        @Size(max = 30) String phone
    ) {
    }

    public record UserSummaryResponse(
        UUID id,
        String fullName,
        @Email String email,
        String status,
        List<String> roles
    ) {
    }

    public record AdminUserResponse(
        UUID id,
        String fullName,
        @Email String email,
        String phone,
        String status,
        List<String> roles,
        Instant createdAt,
        Instant updatedAt
    ) {
    }

    public record UserPageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean last
    ) {
    }

    public record UpdateUserByAdminRequest(
        @NotBlank @Size(max = 255) String fullName,
        @Size(max = 30) String phone,
        @NotBlank String status,
        @NotEmpty Set<String> roleCodes
    ) {
    }
}
