package com.tingbox.modules.realtime;

import com.tingbox.modules.trip.dto.TripDtos;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Slf4j
@Component
@RequiredArgsConstructor
public class TripEventPublisher {

    private final SimpMessagingTemplate messagingTemplate;
    private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();

    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(0L);
        emitters.add(emitter);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> emitters.remove(emitter));
        try {
            emitter.send(SseEmitter.event().name("connected").data(new TripRealtimeEvent("CONNECTED", null, Instant.now())));
        } catch (Exception exception) {
            emitters.remove(emitter);
        }
        return emitter;
    }

    public void publish(String action, TripDtos.TripResponse trip) {
        TripRealtimeEvent event = new TripRealtimeEvent(action, trip, Instant.now());
        messagingTemplate.convertAndSend("/topic/trips", event);
        emitters.forEach(emitter -> {
            try {
                emitter.send(SseEmitter.event().name("trip-event").data(event));
            } catch (Exception exception) {
                log.debug("Removing stale SSE emitter", exception);
                emitters.remove(emitter);
            }
        });
    }
}
