package com.tingbox.modules.realtime;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1/realtime")
@RequiredArgsConstructor
public class RealtimeController {

    private final TripEventPublisher tripEventPublisher;

    @GetMapping("/trips")
    public SseEmitter subscribeTrips() {
        return tripEventPublisher.subscribe();
    }
}
