package com.tingbox.modules.location;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.modules.location.dto.LocationDtos;
import com.tingbox.modules.location.service.LocationService;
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
@RequestMapping("/api/v1/locations")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locationService;

    @GetMapping
    public ApiResponse<List<LocationDtos.LocationResponse>> list() {
        return ApiResponse.ok("Locations loaded successfully.", locationService.listLocations());
    }

    @GetMapping("/{id}")
    public ApiResponse<LocationDtos.LocationResponse> detail(@PathVariable UUID id) {
        return ApiResponse.ok("Location loaded successfully.", locationService.getLocation(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<LocationDtos.LocationResponse> create(@Valid @RequestBody LocationDtos.LocationRequest request) {
        return ApiResponse.created("Location created successfully.", locationService.createLocation(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<LocationDtos.LocationResponse> update(@PathVariable UUID id, @Valid @RequestBody LocationDtos.LocationRequest request) {
        return ApiResponse.ok("Location updated successfully.", locationService.updateLocation(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        locationService.deleteLocation(id);
        return ApiResponse.ok("Location deleted successfully.", null);
    }

    @GetMapping("/{id}/codes")
    public ApiResponse<List<LocationDtos.LocationCodeResponse>> codes(@PathVariable UUID id) {
        return ApiResponse.ok("Location codes loaded successfully.", locationService.listCodes(id));
    }

    @PostMapping("/{id}/codes")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<LocationDtos.LocationCodeResponse> createCode(
        @PathVariable UUID id,
        @Valid @RequestBody LocationDtos.LocationCodeRequest request
    ) {
        return ApiResponse.created("Location code created successfully.", locationService.createCode(id, request));
    }

    @PutMapping("/{id}/codes/{codeId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<LocationDtos.LocationCodeResponse> updateCode(
        @PathVariable UUID id,
        @PathVariable UUID codeId,
        @Valid @RequestBody LocationDtos.LocationCodeRequest request
    ) {
        return ApiResponse.ok("Location code updated successfully.", locationService.updateCode(id, codeId, request));
    }

    @DeleteMapping("/{id}/codes/{codeId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<Void> deleteCode(@PathVariable UUID id, @PathVariable UUID codeId) {
        locationService.deleteCode(id, codeId);
        return ApiResponse.ok("Location code deleted successfully.", null);
    }
}
