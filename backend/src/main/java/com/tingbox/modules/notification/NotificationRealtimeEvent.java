package com.tingbox.modules.notification;

import java.time.Instant;

public record NotificationRealtimeEvent(
    String eventId,
    String category,
    String recipientEmail,
    String title,
    String message,
    String actorName,
    String actorEmail,
    Instant emittedAt
) {
}
