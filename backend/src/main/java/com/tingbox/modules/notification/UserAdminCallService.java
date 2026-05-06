package com.tingbox.modules.notification;

import com.tingbox.config.NotificationProperties;
import com.tingbox.common.exception.ExceptionFactory;
import com.tingbox.modules.user.domain.UserStatus;
import com.tingbox.modules.user.repository.UserRepository;
import com.tingbox.security.UserPrincipal;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserAdminCallService {

    private static final DateTimeFormatter CALL_TIME_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss 'UTC'")
        .withLocale(Locale.ROOT)
        .withZone(ZoneOffset.UTC);

    private final UserRepository userRepository;
    private final NotificationProperties notificationProperties;
    private final NotificationEventPublisher notificationEventPublisher;
    private final AdminCallInboxService adminCallInboxService;

    @Transactional
    public NotificationDtos.UserCallAdminResponse callAdmin(UserPrincipal principal, NotificationDtos.UserCallAdminRequest request) {
        String callerEmail = normalizeEmail(principal.email());
        String callerName = normalizeText(principal.fullName(), callerEmail);
        String subject = request.subject().trim();
        String message = request.message().trim();

        AdminCallRecord record = adminCallInboxService.append(
            principal.userId(),
            callerName,
            callerEmail,
            subject,
            message
        );

        List<String> adminEmails = userRepository.findDistinctEmailsByRoleCodeAndStatus("ROLE_ADMIN", UserStatus.ACTIVE).stream()
            .map(this::normalizeEmail)
            .filter(email -> !email.equals(callerEmail))
            .distinct()
            .toList();

        for (String adminEmail : adminEmails) {
            notificationEventPublisher.publishDispatch(
                "USER_CALL_ADMIN_EMAIL",
                adminEmail,
                "TingBox user request: " + subject,
                composeEmailMessage(record),
                "New user request from " + callerName,
                callerName,
                callerEmail,
                null,
                true,
                false
            );
        }

        notificationEventPublisher.publishDispatch(
            "USER_CALL_ADMIN",
            null,
            subject,
            message,
            message,
            callerName,
            callerEmail,
            notificationProperties.adminCallSocketTopic(),
            false,
            true
        );

        return new NotificationDtos.UserCallAdminResponse(record.id(), record.createdAt(), adminEmails.size());
    }

    public List<NotificationDtos.AdminCallResponse> listAdminCalls() {
        return adminCallInboxService.list().stream()
            .map(record -> new NotificationDtos.AdminCallResponse(
                record.id(),
                record.callerUserId(),
                record.callerName(),
                record.callerEmail(),
                record.subject(),
                record.message(),
                record.createdAt()
            ))
            .toList();
    }

    @Transactional
    public NotificationDtos.AdminCallReplyResponse replyToUserCall(UserPrincipal principal, NotificationDtos.AdminCallReplyRequest request) {
        String callId = request.callId().trim();
        AdminCallRecord record = adminCallInboxService.findById(callId)
            .orElseThrow(() -> ExceptionFactory.notFound("The requested admin call was not found."));

        String adminEmail = normalizeEmail(principal.email());
        String adminName = normalizeText(principal.fullName(), adminEmail);
        String replyMessage = request.message().trim();
        String socketTopic = resolveUserTopic(record.callerUserId());

        NotificationEvent event = notificationEventPublisher.publishDispatch(
            "ADMIN_CALL_REPLY",
            record.callerEmail(),
            "Admin replied to your request: " + record.subject(),
            composeReplyEmailMessage(record, adminName, adminEmail, replyMessage),
            replyMessage,
            adminName,
            adminEmail,
            socketTopic,
            false,
            true
        );

        return new NotificationDtos.AdminCallReplyResponse(record.id(), event.eventId(), event.createdAt());
    }

    private String composeEmailMessage(AdminCallRecord record) {
        return """
            A user has requested admin support.

            Caller: %s <%s>
            Subject: %s
            Time: %s

            Message:
            %s
            """.formatted(
            record.callerName(),
            record.callerEmail(),
            record.subject(),
            CALL_TIME_FORMATTER.format(record.createdAt()),
            record.message()
        );
    }

    private String composeReplyEmailMessage(AdminCallRecord record, String adminName, String adminEmail, String message) {
        return """
            Admin replied to your support request.

            Admin: %s <%s>
            Original subject: %s
            Original request time: %s

            Reply:
            %s
            """.formatted(
            adminName,
            adminEmail,
            record.subject(),
            CALL_TIME_FORMATTER.format(record.createdAt()),
            message
        );
    }

    private String resolveUserTopic(java.util.UUID userId) {
        String prefix = notificationProperties.userCallSocketTopicPrefix();
        if (userId == null) {
            return prefix == null || prefix.isBlank() ? "/topic/user-calls" : prefix;
        }
        if (prefix == null || prefix.isBlank()) {
            return "/topic/user-calls/" + userId;
        }
        return prefix + "/" + userId;
    }

    private String normalizeEmail(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeText(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.trim();
    }
}
