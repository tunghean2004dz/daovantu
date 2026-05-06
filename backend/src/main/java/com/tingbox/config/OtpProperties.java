package com.tingbox.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.otp")
public record OtpProperties(
    int ttlMinutes,
    boolean exposeInResponse
) {
}
