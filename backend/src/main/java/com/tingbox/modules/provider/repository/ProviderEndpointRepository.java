package com.tingbox.modules.provider.repository;

import com.tingbox.modules.provider.domain.ProviderEndpoint;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProviderEndpointRepository extends JpaRepository<ProviderEndpoint, UUID> {

    List<ProviderEndpoint> findByProviderIdOrderByEndpointTypeAsc(UUID providerId);

    Optional<ProviderEndpoint> findByIdAndProviderId(UUID id, UUID providerId);
}
