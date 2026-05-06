package com.tingbox.modules.trip.repository;

import com.tingbox.modules.trip.domain.TripImage;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TripImageRepository extends JpaRepository<TripImage, UUID> {

    @Query("""
        select i.id as id,
               i.trip.id as tripId,
               i.fileName as fileName,
               i.contentType as contentType,
               i.sizeBytes as sizeBytes,
               i.displayOrder as displayOrder,
               i.createdAt as createdAt
        from TripImage i
        where i.trip.id in :tripIds
        order by i.trip.id asc, i.displayOrder asc, i.createdAt asc
        """)
    List<TripImageSummaryProjection> findSummariesByTripIds(@Param("tripIds") Collection<UUID> tripIds);

    @Query("""
        select i.id as id,
               i.trip.id as tripId,
               i.fileName as fileName,
               i.contentType as contentType,
               i.sizeBytes as sizeBytes,
               i.displayOrder as displayOrder,
               i.createdAt as createdAt
        from TripImage i
        where i.trip.id = :tripId
        order by i.displayOrder asc, i.createdAt asc
        """)
    List<TripImageSummaryProjection> findSummariesByTripId(@Param("tripId") UUID tripId);

    Optional<TripImage> findByIdAndTripId(UUID id, UUID tripId);

    long countByTripId(UUID tripId);

    @Query("select max(i.displayOrder) from TripImage i where i.trip.id = :tripId")
    Optional<Integer> findMaxDisplayOrderByTripId(@Param("tripId") UUID tripId);
}
