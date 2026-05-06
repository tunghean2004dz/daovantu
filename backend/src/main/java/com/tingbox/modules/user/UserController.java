package com.tingbox.modules.user;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.modules.user.dto.UserDtos;
import com.tingbox.modules.user.service.UserService;
import com.tingbox.security.UserPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<List<UserDtos.UserSummaryResponse>> list() {
        return ApiResponse.ok("Users loaded successfully.", userService.listUsers());
    }

    @GetMapping("/paged")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<UserDtos.UserPageResponse<UserDtos.AdminUserResponse>> listPaged(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(required = false) String keyword
    ) {
        return ApiResponse.ok("Users loaded successfully.", userService.listUsersPaged(page, size, keyword));
    }

    @GetMapping("/me")
    public ApiResponse<UserDtos.UserProfileResponse> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok("Profile loaded successfully.", userService.getCurrentUser(principal));
    }

    @PutMapping("/me")
    public ApiResponse<UserDtos.UserProfileResponse> updateMe(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody UserDtos.UpdateUserProfileRequest request
    ) {
        return ApiResponse.ok("Profile updated successfully.", userService.updateCurrentUser(principal, request));
    }

    @PutMapping("/{id}/roles")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<UserDtos.UserSummaryResponse> assignRoles(
        @PathVariable UUID id,
        @Valid @RequestBody UserDtos.AssignRolesRequest request
    ) {
        return ApiResponse.ok("Roles assigned successfully.", userService.assignRoles(id, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<UserDtos.AdminUserResponse> updateByAdmin(
        @PathVariable UUID id,
        @Valid @RequestBody UserDtos.UpdateUserByAdminRequest request
    ) {
        return ApiResponse.ok("User updated successfully.", userService.updateUserByAdmin(id, request));
    }
}
