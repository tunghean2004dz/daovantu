package com.tingbox.modules.user.service;

import com.tingbox.common.exception.ExceptionFactory;
import com.tingbox.modules.user.domain.Permission;
import com.tingbox.modules.user.domain.Role;
import com.tingbox.modules.user.domain.User;
import com.tingbox.modules.user.domain.UserStatus;
import com.tingbox.modules.user.dto.UserDtos;
import com.tingbox.modules.user.repository.PermissionRepository;
import com.tingbox.modules.user.repository.RoleRepository;
import com.tingbox.modules.user.repository.UserRepository;
import com.tingbox.security.UserPrincipal;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private static final Set<String> RESERVED_ROLES = Set.of("ROLE_ADMIN", "ROLE_USER");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;

    public UserDtos.UserProfileResponse getCurrentUser(UserPrincipal principal) {
        User user = userRepository.findWithRolesById(principal.userId())
            .orElseThrow(() -> ExceptionFactory.notFound("User account was not found."));
        return toProfile(user);
    }

    public List<UserDtos.UserSummaryResponse> listUsers() {
        return userRepository.findAll().stream()
            .sorted(Comparator.comparing(User::getCreatedAt).reversed())
            .map(user -> new UserDtos.UserSummaryResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getStatus().name(),
                user.getRoles().stream().map(Role::getCode).sorted().toList()
            ))
            .toList();
    }

    public UserDtos.UserPageResponse<UserDtos.AdminUserResponse> listUsersPaged(int page, int size, String keyword) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String normalizedKeyword = keyword == null || keyword.isBlank() ? "" : keyword.trim().toLowerCase(Locale.ROOT);

        Page<User> usersPage = userRepository.findForAdmin(
            normalizedKeyword,
            PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        return new UserDtos.UserPageResponse<>(
            usersPage.getContent().stream().map(this::toAdminUserResponse).toList(),
            usersPage.getNumber(),
            usersPage.getSize(),
            usersPage.getTotalElements(),
            usersPage.getTotalPages(),
            usersPage.isLast()
        );
    }

    @Transactional
    public UserDtos.UserProfileResponse updateCurrentUser(UserPrincipal principal, UserDtos.UpdateUserProfileRequest request) {
        User user = userRepository.findById(principal.userId())
            .orElseThrow(() -> ExceptionFactory.notFound("User account was not found."));
        user.setFullName(request.fullName().trim());
        user.setPhone(normalize(request.phone()));
        return toProfile(user);
    }

    public List<UserDtos.RoleResponse> listRoles() {
        return roleRepository.findAll().stream()
            .sorted(Comparator.comparing(Role::getCode))
            .map(this::toRoleResponse)
            .toList();
    }

    @Transactional
    public UserDtos.RoleResponse createRole(UserDtos.RoleRequest request) {
        String code = normalizeRoleCode(request.code());
        if (roleRepository.existsByCode(code)) {
            throw ExceptionFactory.conflict("Role code already exists.");
        }

        Role role = new Role();
        role.setCode(code);
        role.setName(request.name().trim());
        role.setDescription(normalize(request.description()));
        role.setPermissions(resolvePermissions(request.permissionCodes()));
        return toRoleResponse(roleRepository.save(role));
    }

    @Transactional
    public UserDtos.RoleResponse updateRole(UUID roleId, UserDtos.RoleRequest request) {
        Role role = roleRepository.findById(roleId)
            .orElseThrow(() -> ExceptionFactory.notFound("Role not found."));
        role.setCode(normalizeRoleCode(request.code()));
        role.setName(request.name().trim());
        role.setDescription(normalize(request.description()));
        role.setPermissions(resolvePermissions(request.permissionCodes()));
        return toRoleResponse(role);
    }

    @Transactional
    public void deleteRole(UUID roleId) {
        Role role = roleRepository.findById(roleId)
            .orElseThrow(() -> ExceptionFactory.notFound("Role not found."));
        if (RESERVED_ROLES.contains(role.getCode())) {
            throw ExceptionFactory.conflict("System roles cannot be deleted.");
        }
        if (roleRepository.countAssignedUsers(roleId) > 0) {
            throw ExceptionFactory.conflict("Role cannot be deleted while assigned to users.");
        }
        roleRepository.delete(role);
    }

    @Transactional
    public UserDtos.UserSummaryResponse assignRoles(UUID userId, UserDtos.AssignRolesRequest request) {
        User user = userRepository.findWithRolesById(userId)
            .orElseThrow(() -> ExceptionFactory.notFound("Target user not found."));
        List<Role> roles = roleRepository.findByCodeIn(request.roleCodes().stream().map(this::normalizeRoleCode).toList());
        if (roles.size() != request.roleCodes().size()) {
            throw ExceptionFactory.badRequest("One or more roles do not exist.");
        }
        user.setRoles(new LinkedHashSet<>(roles));
        return new UserDtos.UserSummaryResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getStatus().name(),
            user.getRoles().stream().map(Role::getCode).sorted().toList()
        );
    }

    @Transactional
    public UserDtos.AdminUserResponse updateUserByAdmin(UUID userId, UserDtos.UpdateUserByAdminRequest request) {
        User user = userRepository.findWithRolesById(userId)
            .orElseThrow(() -> ExceptionFactory.notFound("Target user not found."));

        user.setFullName(request.fullName().trim());
        user.setPhone(normalize(request.phone()));
        user.setStatus(resolveUserStatus(request.status()));
        user.setRoles(resolveRoles(request.roleCodes()));

        return toAdminUserResponse(user);
    }

    public UserDtos.UserProfileResponse toProfile(User user) {
        Set<String> permissions = new LinkedHashSet<>();
        List<String> roles = user.getRoles().stream().map(Role::getCode).sorted().toList();
        user.getRoles().forEach(role -> role.getPermissions().forEach(permission -> permissions.add(permission.getCode())));
        return new UserDtos.UserProfileResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getPhone(),
            user.getStatus().name(),
            roles,
            permissions.stream().sorted().toList(),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }

    private UserDtos.AdminUserResponse toAdminUserResponse(User user) {
        return new UserDtos.AdminUserResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getPhone(),
            user.getStatus().name(),
            user.getRoles().stream().map(Role::getCode).sorted().toList(),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }

    private UserDtos.RoleResponse toRoleResponse(Role role) {
        return new UserDtos.RoleResponse(
            role.getId(),
            role.getCode(),
            role.getName(),
            role.getDescription(),
            role.getPermissions().stream()
                .sorted(Comparator.comparing(Permission::getCode))
                .map(permission -> new UserDtos.PermissionResponse(permission.getCode(), permission.getName()))
                .toList(),
            role.getCreatedAt()
        );
    }

    private Set<Permission> resolvePermissions(Set<String> permissionCodes) {
        List<Permission> permissions = permissionRepository.findByCodeIn(permissionCodes);
        if (permissions.size() != permissionCodes.size()) {
            throw ExceptionFactory.badRequest("One or more permissions do not exist.");
        }
        return new LinkedHashSet<>(permissions);
    }

    private Set<Role> resolveRoles(Set<String> roleCodes) {
        List<Role> roles = roleRepository.findByCodeIn(roleCodes.stream().map(this::normalizeRoleCode).toList());
        if (roles.size() != roleCodes.size()) {
            throw ExceptionFactory.badRequest("One or more roles do not exist.");
        }
        return new LinkedHashSet<>(roles);
    }

    private UserStatus resolveUserStatus(String status) {
        try {
            return UserStatus.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException | NullPointerException exception) {
            throw ExceptionFactory.badRequest("User status is invalid.");
        }
    }

    private String normalizeRoleCode(String code) {
        String normalized = code.trim().toUpperCase(Locale.ROOT);
        return normalized.startsWith("ROLE_") ? normalized : "ROLE_" + normalized;
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
