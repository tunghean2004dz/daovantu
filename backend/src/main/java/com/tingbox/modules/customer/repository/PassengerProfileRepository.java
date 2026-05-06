package com.tingbox.modules.customer.repository;

import com.tingbox.modules.customer.domain.PassengerProfile;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PassengerProfileRepository extends JpaRepository<PassengerProfile, UUID> {

    List<PassengerProfile> findByCustomerIdOrderByFullNameAsc(UUID customerId);

    Optional<PassengerProfile> findByIdAndCustomerId(UUID id, UUID customerId);
}
