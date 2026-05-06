package com.tingbox.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.mail-sender")
public record MailSenderProperties(
    boolean enabled,
    String fromAddress,
    String fromName
) {
}
