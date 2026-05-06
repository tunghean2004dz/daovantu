package com.tingbox.modules.activity.service;

import com.tingbox.modules.activity.domain.ActivityLog;
import com.tingbox.modules.activity.repository.ActivityLogRepository;
import com.tingbox.modules.customer.domain.Customer;
import com.tingbox.modules.user.domain.User;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
@RequiredArgsConstructor
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;

    @Transactional
    public void log(String action, User actor, Customer customer) {
        ActivityLog log = new ActivityLog();
        log.setAction(action);
        log.setActorUser(actor);
        log.setCustomer(customer);
        HttpServletRequest request = currentRequest();
        if (request != null) {
            log.setIpAddress(resolveClientIp(request));
            log.setDeviceInfo(request.getHeader("User-Agent"));
        }
        activityLogRepository.save(log);
    }

    private HttpServletRequest currentRequest() {
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        if (attributes instanceof ServletRequestAttributes servletRequestAttributes) {
            return servletRequestAttributes.getRequest();
        }
        return null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        return Optional.ofNullable(request.getHeader("X-Forwarded-For"))
            .map(value -> value.split(",")[0].trim())
            .filter(value -> !value.isBlank())
            .orElse(request.getRemoteAddr());
    }
}
