package com.tingbox.modules.provider.repository;

import com.tingbox.modules.provider.domain.Provider;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProviderRepository extends JpaRepository<Provider, UUID> {

    List<Provider> findAllByOrderByNameAsc();
}
