package com.tingbox.modules.notification;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;
import org.springframework.stereotype.Component;

@Component
public class AdminCallInboxService {

    private static final int MAX_RECORDS = 200;

    private final Deque<AdminCallRecord> records = new ConcurrentLinkedDeque<>();

    public synchronized AdminCallRecord append(UUID callerUserId, String callerName, String callerEmail, String subject, String message) {
        AdminCallRecord record = new AdminCallRecord(
            UUID.randomUUID().toString(),
            callerUserId,
            callerName,
            callerEmail,
            subject,
            message,
            Instant.now()
        );
        records.addFirst(record);
        while (records.size() > MAX_RECORDS) {
            records.removeLast();
        }
        return record;
    }

    public synchronized List<AdminCallRecord> list() {
        return new ArrayList<>(records);
    }

    public synchronized Optional<AdminCallRecord> findById(String id) {
        if (id == null || id.isBlank()) {
            return Optional.empty();
        }
        return records.stream()
            .filter(record -> record.id().equals(id))
            .findFirst();
    }
}
