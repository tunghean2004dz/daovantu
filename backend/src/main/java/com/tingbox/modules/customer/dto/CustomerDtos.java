package com.tingbox.modules.customer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class CustomerDtos {

    private CustomerDtos() {
    }

    public record CustomerOwnerResponse(
        UUID userId,
        String fullName,
        String email
    ) {
    }

    public record CustomerRequest(
        UUID userId,
        LocalDate dob,
        @Size(max = 20) String gender,
        String address
    ) {
    }

    public record CustomerContactRequest(
        @NotBlank String type,
        @NotBlank String value,
        @NotNull Boolean isPrimary
    ) {
    }

    public record IdentityDocumentRequest(
        @NotBlank String docType,
        @NotBlank String docNo,
        LocalDate issueDate,
        String issuePlace,
        LocalDate expiryDate,
        String imageUrl
    ) {
    }

    public record PassengerProfileRequest(
        @NotBlank String fullName,
        LocalDate dob,
        @Size(max = 20) String gender,
        String note
    ) {
    }

    public record ActivityResponse(
        UUID id,
        String action,
        String actorEmail,
        String ipAddress,
        String deviceInfo,
        Instant createdAt
    ) {
    }

    public record CustomerContactResponse(
        UUID id,
        String type,
        String value,
        boolean isPrimary
    ) {
    }

    public record IdentityDocumentResponse(
        UUID id,
        String docType,
        String docNo,
        LocalDate issueDate,
        String issuePlace,
        LocalDate expiryDate,
        String imageUrl,
        String verifiedStatus
    ) {
    }

    public record PassengerProfileResponse(
        UUID id,
        String fullName,
        LocalDate dob,
        String gender,
        String note
    ) {
    }

    public record CustomerSummaryResponse(
        UUID id,
        CustomerOwnerResponse owner,
        LocalDate dob,
        String gender,
        String address,
        Instant createdAt,
        Instant updatedAt
    ) {
    }

    public record CustomerResponse(
        UUID id,
        CustomerOwnerResponse owner,
        LocalDate dob,
        String gender,
        String address,
        List<CustomerContactResponse> contacts,
        List<IdentityDocumentResponse> documents,
        List<PassengerProfileResponse> passengers,
        List<ActivityResponse> activities,
        Instant createdAt,
        Instant updatedAt
    ) {
    }
}
