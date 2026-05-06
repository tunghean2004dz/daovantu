package com.tingbox.modules.provider;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.modules.provider.dto.ProviderDtos;
import com.tingbox.modules.provider.service.ProviderService;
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
@RequestMapping("/api/v1/providers")
@RequiredArgsConstructor
public class ProviderController {

    private final ProviderService providerService;

    @GetMapping
    public ApiResponse<List<ProviderDtos.ProviderResponse>> list() {
        return ApiResponse.ok("Providers loaded successfully.", providerService.listProviders());
    }

    @GetMapping("/{id}")
    public ApiResponse<ProviderDtos.ProviderResponse> detail(@PathVariable UUID id) {
        return ApiResponse.ok("Provider loaded successfully.", providerService.getProvider(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ProviderDtos.ProviderResponse> create(@Valid @RequestBody ProviderDtos.ProviderRequest request) {
        return ApiResponse.created("Provider created successfully.", providerService.createProvider(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<ProviderDtos.ProviderResponse> update(@PathVariable UUID id, @Valid @RequestBody ProviderDtos.ProviderRequest request) {
        return ApiResponse.ok("Provider updated successfully.", providerService.updateProvider(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        providerService.deleteProvider(id);
        return ApiResponse.ok("Provider deleted successfully.", null);
    }

    @GetMapping("/{id}/endpoints")
    public ApiResponse<List<ProviderDtos.ProviderEndpointResponse>> endpoints(@PathVariable UUID id) {
        return ApiResponse.ok("Provider endpoints loaded successfully.", providerService.listEndpoints(id));
    }

    @PostMapping("/{id}/endpoints")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ProviderDtos.ProviderEndpointResponse> createEndpoint(
        @PathVariable UUID id,
        @Valid @RequestBody ProviderDtos.ProviderEndpointRequest request
    ) {
        return ApiResponse.created("Provider endpoint created successfully.", providerService.createEndpoint(id, request));
    }

    @PutMapping("/{id}/endpoints/{endpointId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<ProviderDtos.ProviderEndpointResponse> updateEndpoint(
        @PathVariable UUID id,
        @PathVariable UUID endpointId,
        @Valid @RequestBody ProviderDtos.ProviderEndpointRequest request
    ) {
        return ApiResponse.ok("Provider endpoint updated successfully.", providerService.updateEndpoint(id, endpointId, request));
    }

    @DeleteMapping("/{id}/endpoints/{endpointId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<Void> deleteEndpoint(@PathVariable UUID id, @PathVariable UUID endpointId) {
        providerService.deleteEndpoint(id, endpointId);
        return ApiResponse.ok("Provider endpoint deleted successfully.", null);
    }
}
