package com.tingbox.modules.notification;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class NotificationDtos {

    private NotificationDtos() {
    }

    public record DispatchRequest(
        @Email @Size(max = 255) String recipientEmail,
        @NotBlank @Size(max = 255) String title,
        @NotBlank @Size(max = 2000) String message,
        Boolean sendEmail,
        Boolean pushSocket
    ) {
    }

    public record DispatchResponse(
        String eventId,
        String category,
        Instant queuedAt
    ) {
    }

    public record SocketCallRequest(
        @Email @Size(max = 255) String recipientEmail,
        @NotBlank @Size(max = 255) String title,
        @NotBlank @Size(max = 2000) String message,
        Boolean sendEmail
    ) {
    }

    public record UserCallAdminRequest(
        @NotBlank @Size(max = 255) String subject,
        @NotBlank @Size(max = 4000) String message
    ) {
    }

    public record UserCallAdminResponse(
        String callId,
        Instant queuedAt,
        int notifiedAdminCount
    ) {
    }

    public record AdminCallResponse(
        String id,
        UUID callerUserId,
        String callerName,
        String callerEmail,
        String subject,
        String message,
        Instant createdAt
    ) {
    }

    public record AdminCallReplyRequest(
        @NotBlank @Size(max = 100) String callId,
        @NotBlank @Size(max = 4000) String message
    ) {
    }

    public record AdminCallReplyResponse(
        String callId,
        String eventId,
        Instant queuedAt
    ) {
    }
}
