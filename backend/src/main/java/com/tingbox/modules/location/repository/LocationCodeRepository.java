package com.tingbox.modules.location.repository;

import com.tingbox.modules.location.domain.LocationCode;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LocationCodeRepository extends JpaRepository<LocationCode, UUID> {

    List<LocationCode> findByLocationIdOrderByCodeTypeAsc(UUID locationId);

    Optional<LocationCode> findByIdAndLocationId(UUID id, UUID locationId);
}
