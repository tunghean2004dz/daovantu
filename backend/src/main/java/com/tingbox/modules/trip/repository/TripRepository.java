package com.tingbox.modules.trip.repository;

import com.tingbox.modules.trip.domain.Trip;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TripRepository extends JpaRepository<Trip, UUID> {

    @EntityGraph(attributePaths = {"provider", "fromLocation", "toLocation"})
    List<Trip> findAllByOrderByDepartureTimeAsc();

    @Override
    @EntityGraph(attributePaths = {"provider", "fromLocation", "toLocation"})
    java.util.Optional<Trip> findById(UUID id);
}
