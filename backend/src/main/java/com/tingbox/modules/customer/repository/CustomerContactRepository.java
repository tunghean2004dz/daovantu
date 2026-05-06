package com.tingbox.modules.customer.repository;

import com.tingbox.modules.customer.domain.CustomerContact;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerContactRepository extends JpaRepository<CustomerContact, UUID> {

    List<CustomerContact> findByCustomerIdOrderByTypeAscValueAsc(UUID customerId);

    Optional<CustomerContact> findByIdAndCustomerId(UUID id, UUID customerId);
}
