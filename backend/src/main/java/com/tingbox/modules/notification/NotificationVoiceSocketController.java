package com.tingbox.modules.notification;

import jakarta.validation.Valid;
import java.time.Instant;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.util.StringUtils;
import org.springframework.validation.annotation.Validated;

@Validated
@Controller
@RequiredArgsConstructor
public class NotificationVoiceSocketController {

    private static final String ADMIN_TOPIC = "/topic/voice-calls/admin";
    private static final String USER_TOPIC_PREFIX = "/topic/voice-calls/";

    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/notifications/voice-signal")
    public void signal(@Valid NotificationVoiceSignal request) {
        NotificationVoiceSignal signal = normalize(request);
        if (shouldBroadcastToAdmins(signal)) {
            messagingTemplate.convertAndSend(ADMIN_TOPIC, signal);
            return;
        }
        if (!StringUtils.hasText(signal.toUserId())) {
            return;
        }
        messagingTemplate.convertAndSend(USER_TOPIC_PREFIX + signal.toUserId(), signal);
    }

    private NotificationVoiceSignal normalize(NotificationVoiceSignal request) {
        return new NotificationVoiceSignal(
            normalizeType(request.type()),
            normalize(request.callId()),
            normalize(request.fromUserId()),
            normalize(request.fromName()),
            normalize(request.toUserId()),
            request.sdp(),
            request.candidate(),
            normalize(request.sdpMid()),
            request.sdpMLineIndex(),
            Instant.now()
        );
    }

    private boolean shouldBroadcastToAdmins(NotificationVoiceSignal signal) {
        if (StringUtils.hasText(signal.toUserId())) {
            return false;
        }
        return "invite".equals(signal.type()) || "cancel-invite".equals(signal.type());
    }

    private String normalizeType(String value) {
        String normalized = normalize(value);
        return normalized == null ? "" : normalized.toLowerCase(Locale.ROOT);
    }

    private String normalize(String value) {
        return value == null ? null : value.trim();
    }
}
