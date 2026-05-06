package com.tingbox.modules.notification;

import com.tingbox.config.NotificationProperties;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class NotificationSocketPublisher {

    private final SimpMessagingTemplate messagingTemplate;
    private final NotificationProperties notificationProperties;

    public void publish(NotificationEvent event) {
        String message = event.socketMessage() == null || event.socketMessage().isBlank()
            ? event.emailMessage()
            : event.socketMessage();
        String topic = event.socketTopic() == null || event.socketTopic().isBlank()
            ? notificationProperties.socketTopic()
            : event.socketTopic();
        NotificationRealtimeEvent realtimeEvent = new NotificationRealtimeEvent(
            event.eventId(),
            event.category(),
            event.recipientEmail(),
            event.title(),
            message,
            event.actorName(),
            event.actorEmail(),
            Instant.now()
        );
        messagingTemplate.convertAndSend(topic, realtimeEvent);
    }
}
