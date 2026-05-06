package com.tingbox;

import com.tingbox.config.CorsProperties;
import com.tingbox.config.MailSenderProperties;
import com.tingbox.config.NotificationProperties;
import com.tingbox.config.OtpProperties;
import com.tingbox.config.RateLimitProperties;
import com.tingbox.security.JwtProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({
    JwtProperties.class,
    CorsProperties.class,
    OtpProperties.class,
    RateLimitProperties.class,
    NotificationProperties.class,
    MailSenderProperties.class
})
public class TingboxApplication {

    public static void main(String[] args) {
        SpringApplication.run(TingboxApplication.class, args);
    }
}
