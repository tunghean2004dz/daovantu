package com.tingbox.modules.notification;

import com.tingbox.config.MailSenderProperties;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Slf4j
@Component
@RequiredArgsConstructor
public class SmtpEmailSender implements EmailSender {

    private final JavaMailSender mailSender;
    private final MailSenderProperties mailSenderProperties;

    @Override
    public void send(String toEmail, String subject, String body) {
        if (!mailSenderProperties.enabled()) {
            log.info("Email sender is disabled. Skip sending email to {}", toEmail);
            return;
        }
        String fromAddress = mailSenderProperties.fromAddress();
        if (!StringUtils.hasText(fromAddress)) {
            log.error("Email sender is enabled but app.mail-sender.from-address is empty.");
            return;
        }
        if (!StringUtils.hasText(toEmail)) {
            log.warn("Skip email send because recipient is empty.");
            return;
        }
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, "UTF-8");
            String fromName = mailSenderProperties.fromName();
            if (StringUtils.hasText(fromName)) {
                helper.setFrom(new InternetAddress(fromAddress, fromName));
            } else {
                helper.setFrom(fromAddress);
            }
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(body, false);
            mailSender.send(mimeMessage);
        } catch (Exception exception) {
            log.error("Unable to send email to {}", toEmail, exception);
        }
    }
}
