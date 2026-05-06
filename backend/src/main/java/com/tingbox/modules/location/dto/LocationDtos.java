package com.tingbox.modules.location.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class LocationDtos {

    private LocationDtos() {
    }

    public record LocationRequest(
        @NotBlank String name,
        @NotBlank String locationType,
        String country,
        String city,
        @NotBlank String status
    ) {
    }

    public record LocationCodeRequest(
        @NotBlank String codeType,
        @NotBlank String codeValue
    ) {
    }

    public record LocationCodeResponse(
        UUID id,
        String codeType,
        String codeValue
    ) {
    }

    public record LocationResponse(
        UUID id,
        String name,
        String locationType,
        String country,
        String city,
        String status,
        List<LocationCodeResponse> codes,
        Instant createdAt,
        Instant updatedAt
    ) {
    }
}
