package com.tingbox.modules.location.repository;

import com.tingbox.modules.location.domain.Location;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LocationRepository extends JpaRepository<Location, UUID> {

    List<Location> findAllByOrderByNameAsc();
}
