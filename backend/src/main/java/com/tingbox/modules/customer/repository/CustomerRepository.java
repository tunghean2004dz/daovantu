package com.tingbox.modules.customer.repository;

import com.tingbox.modules.customer.domain.Customer;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<Customer, UUID> {

    Optional<Customer> findByUserId(UUID userId);

    List<Customer> findAllByOrderByCreatedAtDesc();

    boolean existsByUserId(UUID userId);
}
