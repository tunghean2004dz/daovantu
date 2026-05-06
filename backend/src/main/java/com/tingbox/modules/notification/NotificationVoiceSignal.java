package com.tingbox.modules.notification;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record NotificationVoiceSignal(
    @NotBlank @Size(max = 40) String type,
    @NotBlank @Size(max = 100) String callId,
    @NotBlank @Size(max = 100) String fromUserId,
    @Size(max = 255) String fromName,
    @Size(max = 100) String toUserId,
    @Size(max = 20000) String sdp,
    @Size(max = 10000) String candidate,
    @Size(max = 100) String sdpMid,
    Integer sdpMLineIndex,
    Instant emittedAt
) {
}
