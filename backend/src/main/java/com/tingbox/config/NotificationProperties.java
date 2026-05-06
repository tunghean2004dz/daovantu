package com.tingbox.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.notification")
public record NotificationProperties(
    String exchange,
    String queue,
    String routingKey,
    String socketTopic,
    String adminCallSocketTopic,
    String userCallSocketTopicPrefix
) {
}
