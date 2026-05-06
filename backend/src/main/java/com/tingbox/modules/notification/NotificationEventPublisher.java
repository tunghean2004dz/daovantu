package com.tingbox.modules.notification;

import com.tingbox.config.NotificationProperties;
import com.tingbox.modules.user.domain.OtpType;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class NotificationEventPublisher {

    private static final DateTimeFormatter OTP_EXPIRY_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss 'UTC'")
        .withLocale(Locale.ROOT)
        .withZone(ZoneOffset.UTC);

    private final RabbitTemplate rabbitTemplate;
    private final NotificationProperties notificationProperties;

    public NotificationEvent publishOtp(String recipientEmail, OtpType otpType, String otpCode, Instant expiredAt) {
        String title = otpType == OtpType.ACCOUNT_ACTIVATION
            ? "TingBox account activation OTP"
            : "TingBox password reset OTP";
        String category = otpType == OtpType.ACCOUNT_ACTIVATION
            ? "ACCOUNT_ACTIVATION_OTP"
            : "PASSWORD_RESET_OTP";
        String emailMessage = "Your OTP is " + otpCode + ". It expires at " + OTP_EXPIRY_FORMATTER.format(expiredAt) + ".";
        String socketMessage = otpType == OtpType.ACCOUNT_ACTIVATION
            ? "Activation OTP has been sent to email."
            : "Password reset OTP has been sent to email.";
        NotificationEvent event = new NotificationEvent(
            UUID.randomUUID().toString(),
            category,
            normalizeEmail(recipientEmail),
            title,
            emailMessage,
            socketMessage,
            null,
            null,
            null,
            true,
            true,
            Instant.now()
        );
        publish(event);
        return event;
    }

    public NotificationEvent publishDispatch(
        String category,
        String recipientEmail,
        String title,
        String message,
        boolean sendEmail,
        boolean pushSocket
    ) {
        return publishDispatch(
            category,
            recipientEmail,
            title,
            message,
            message,
            null,
            null,
            null,
            sendEmail,
            pushSocket
        );
    }

    public NotificationEvent publishDispatch(
        String category,
        String recipientEmail,
        String title,
        String emailMessage,
        String socketMessage,
        String actorName,
        String actorEmail,
        String socketTopic,
        boolean sendEmail,
        boolean pushSocket
    ) {
        NotificationEvent event = new NotificationEvent(
            UUID.randomUUID().toString(),
            category,
            normalizeEmail(recipientEmail),
            title,
            emailMessage,
            socketMessage,
            normalize(actorName),
            normalizeEmail(actorEmail),
            normalize(socketTopic),
            sendEmail,
            pushSocket,
            Instant.now()
        );
        publish(event);
        return event;
    }

    private void publish(NotificationEvent event) {
        rabbitTemplate.convertAndSend(
            notificationProperties.exchange(),
            notificationProperties.routingKey(),
            event
        );
    }

    private String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
