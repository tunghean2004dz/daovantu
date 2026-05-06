package com.tingbox.modules.activity.repository;

import com.tingbox.modules.activity.domain.ActivityLog;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, UUID> {

    List<ActivityLog> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);
}
