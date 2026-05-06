package com.tingbox.modules.user;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.modules.user.dto.UserDtos;
import com.tingbox.modules.user.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/roles")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class RoleController {

    private final UserService userService;

    @GetMapping
    public ApiResponse<List<UserDtos.RoleResponse>> list() {
        return ApiResponse.ok("Roles loaded successfully.", userService.listRoles());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserDtos.RoleResponse> create(@Valid @RequestBody UserDtos.RoleRequest request) {
        return ApiResponse.created("Role created successfully.", userService.createRole(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<UserDtos.RoleResponse> update(@PathVariable UUID id, @Valid @RequestBody UserDtos.RoleRequest request) {
        return ApiResponse.ok("Role updated successfully.", userService.updateRole(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        userService.deleteRole(id);
        return ApiResponse.ok("Role deleted successfully.", null);
    }
}
