package com.tingbox.modules.notification;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.security.UserPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationEventPublisher notificationEventPublisher;
    private final UserAdminCallService userAdminCallService;

    @PostMapping("/dispatch")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ApiResponse<NotificationDtos.DispatchResponse> dispatch(@Valid @RequestBody NotificationDtos.DispatchRequest request) {
        boolean sendEmail = request.sendEmail() == null || request.sendEmail();
        boolean pushSocket = request.pushSocket() == null || request.pushSocket();
        NotificationEvent event = notificationEventPublisher.publishDispatch(
            "MANUAL_DISPATCH",
            request.recipientEmail(),
            request.title().trim(),
            request.message().trim(),
            sendEmail,
            pushSocket
        );
        return ApiResponse.ok(
            "Notification event queued successfully.",
            new NotificationDtos.DispatchResponse(event.eventId(), event.category(), event.createdAt())
        );
    }

    @PostMapping("/call-admin")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ApiResponse<NotificationDtos.UserCallAdminResponse> callAdmin(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody NotificationDtos.UserCallAdminRequest request
    ) {
        return ApiResponse.ok(
            "Your request has been delivered to admins.",
            userAdminCallService.callAdmin(principal, request)
        );
    }

    @GetMapping("/admin-calls")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<NotificationDtos.AdminCallResponse>> listAdminCalls() {
        return ApiResponse.ok("Admin call inbox loaded successfully.", userAdminCallService.listAdminCalls());
    }

    @PostMapping("/admin-calls/reply")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ApiResponse<NotificationDtos.AdminCallReplyResponse> replyToAdminCall(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody NotificationDtos.AdminCallReplyRequest request
    ) {
        return ApiResponse.ok(
            "Reply has been delivered to the caller.",
            userAdminCallService.replyToUserCall(principal, request)
        );
    }
}
