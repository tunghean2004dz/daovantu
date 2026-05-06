package com.tingbox.modules.trip.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class TripDtos {

    private TripDtos() {
    }

    public record TripRequest(
        @NotNull UUID providerId,
        @NotBlank String tripType,
        @NotNull UUID fromLocationId,
        @NotNull UUID toLocationId,
        @NotNull OffsetDateTime departureTime,
        @NotNull OffsetDateTime arrivalTime,
        @NotNull @DecimalMin("0.0") BigDecimal price,
        @NotBlank String status
    ) {
    }

    public record TripLocationResponse(
        UUID id,
        String name,
        String city,
        String country,
        String locationType
    ) {
    }

    public record TripProviderResponse(
        UUID id,
        String name,
        String status
    ) {
    }

    public record TripImageResponse(
        UUID id,
        String fileName,
        String contentType,
        long sizeBytes,
        int displayOrder,
        String contentUrl,
        Instant createdAt
    ) {
    }

    public record TripImageContentResponse(
        String fileName,
        String contentType,
        byte[] content
    ) {
    }

    public record TripResponse(
        UUID id,
        TripProviderResponse provider,
        String tripType,
        TripLocationResponse fromLocation,
        TripLocationResponse toLocation,
        OffsetDateTime departureTime,
        OffsetDateTime arrivalTime,
        BigDecimal price,
        String status,
        List<TripImageResponse> images,
        Instant createdAt,
        Instant updatedAt
    ) {
    }

    public record TripSearchRequest(
        String from,
        String to,
        LocalDate date,
        String type
    ) {
    }
}
