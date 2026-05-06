package com.tingbox.modules.notification;

import java.time.Instant;
import java.util.UUID;

public record AdminCallRecord(
    String id,
    UUID callerUserId,
    String callerName,
    String callerEmail,
    String subject,
    String message,
    Instant createdAt
) {
}
