package com.tingbox.modules.realtime;

import com.tingbox.modules.trip.dto.TripDtos;
import java.time.Instant;

public record TripRealtimeEvent(
    String action,
    TripDtos.TripResponse trip,
    Instant emittedAt
) {
}
