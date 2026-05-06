package com.tingbox.modules.notification;

import java.time.Instant;

public record NotificationEvent(
    String eventId,
    String category,
    String recipientEmail,
    String title,
    String emailMessage,
    String socketMessage,
    String actorName,
    String actorEmail,
    String socketTopic,
    boolean sendEmail,
    boolean pushSocket,
    Instant createdAt
) {
}
