package com.tingbox.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class NotificationRabbitConfig {

    @Bean
    public DirectExchange notificationExchange(NotificationProperties properties) {
        return new DirectExchange(properties.exchange());
    }

    @Bean
    public Queue notificationQueue(NotificationProperties properties) {
        return new Queue(properties.queue(), true);
    }

    @Bean
    public Binding notificationBinding(
        Queue notificationQueue,
        DirectExchange notificationExchange,
        NotificationProperties properties
    ) {
        return BindingBuilder.bind(notificationQueue).to(notificationExchange).with(properties.routingKey());
    }

    @Bean
    public MessageConverter rabbitMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
