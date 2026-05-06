package com.tingbox.modules.notification;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.stereotype.Controller;
import org.springframework.util.StringUtils;
import org.springframework.validation.annotation.Validated;

@Validated
@Controller
@RequiredArgsConstructor
public class NotificationSocketController {

    private final NotificationEventPublisher notificationEventPublisher;

    @MessageMapping("/notifications/call")
    public void call(@Valid NotificationDtos.SocketCallRequest request) {
        boolean sendEmail = (request.sendEmail() != null && request.sendEmail()) && StringUtils.hasText(request.recipientEmail());
        notificationEventPublisher.publishDispatch(
            "SOCKET_CALL",
            request.recipientEmail(),
            request.title().trim(),
            request.message().trim(),
            sendEmail,
            true
        );
    }
}
