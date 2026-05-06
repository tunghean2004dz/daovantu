package com.tingbox.modules.customer.repository;

import com.tingbox.modules.customer.domain.IdentityDocument;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdentityDocumentRepository extends JpaRepository<IdentityDocument, UUID> {

    List<IdentityDocument> findByCustomerIdOrderByDocTypeAscDocNoAsc(UUID customerId);

    Optional<IdentityDocument> findByIdAndCustomerId(UUID id, UUID customerId);

    boolean existsByCustomerIdAndDocNoIgnoreCase(UUID customerId, String docNo);
}
