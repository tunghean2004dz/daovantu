package com.tingbox.modules.provider.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ProviderDtos {

    private ProviderDtos() {
    }

    public record ProviderRequest(
        @NotBlank String name,
        @Size(max = 100) String taxCode,
        @Size(max = 30) String phone,
        @Size(max = 255) String email,
        String address,
        @NotBlank String status
    ) {
    }

    public record ProviderEndpointRequest(
        @NotBlank String endpointType,
        @NotBlank String baseUrl,
        String authConfig,
        @NotBlank String status
    ) {
    }

    public record ProviderEndpointResponse(
        UUID id,
        String endpointType,
        String baseUrl,
        String authConfig,
        String status
    ) {
    }

    public record ProviderResponse(
        UUID id,
        String name,
        String taxCode,
        String phone,
        String email,
        String address,
        String status,
        List<ProviderEndpointResponse> endpoints,
        Instant createdAt,
        Instant updatedAt
    ) {
    }
}
