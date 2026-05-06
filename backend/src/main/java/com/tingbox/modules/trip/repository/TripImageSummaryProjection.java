package com.tingbox.modules.trip.repository;

import java.time.Instant;
import java.util.UUID;

public interface TripImageSummaryProjection {

    UUID getId();

    UUID getTripId();

    String getFileName();

    String getContentType();

    Long getSizeBytes();

    Integer getDisplayOrder();

    Instant getCreatedAt();
}
