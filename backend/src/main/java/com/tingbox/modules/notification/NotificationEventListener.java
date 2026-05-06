package com.tingbox.modules.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventListener {

    private final EmailSender emailSender;
    private final NotificationSocketPublisher notificationSocketPublisher;

    @RabbitListener(queues = "${app.notification.queue}")
    public void onEvent(NotificationEvent event) {
        if (event == null) {
            return;
        }
        if (event.sendEmail() && StringUtils.hasText(event.recipientEmail())) {
            emailSender.send(event.recipientEmail(), event.title(), event.emailMessage());
        }
        if (event.pushSocket()) {
            notificationSocketPublisher.publish(event);
        }
        log.debug("Processed notification event {}", event.eventId());
    }
}
