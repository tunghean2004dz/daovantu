package com.tingbox.modules.trip.service;

import com.tingbox.common.exception.ExceptionFactory;
import com.tingbox.modules.location.domain.Location;
import com.tingbox.modules.location.repository.LocationRepository;
import com.tingbox.modules.provider.domain.Provider;
import com.tingbox.modules.provider.repository.ProviderRepository;
import com.tingbox.modules.realtime.TripEventPublisher;
import com.tingbox.modules.trip.domain.Trip;
import com.tingbox.modules.trip.domain.TripImage;
import com.tingbox.modules.trip.dto.TripDtos;
import com.tingbox.modules.trip.repository.TripImageRepository;
import com.tingbox.modules.trip.repository.TripImageSummaryProjection;
import com.tingbox.modules.trip.repository.TripRepository;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TripService {

    private static final long MAX_IMAGE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final int MAX_IMAGES_PER_TRIP = 20;

    private final TripRepository tripRepository;
    private final ProviderRepository providerRepository;
    private final LocationRepository locationRepository;
    private final TripImageRepository tripImageRepository;
    private final TripEventPublisher tripEventPublisher;

    public List<TripDtos.TripResponse> listTrips() {
        List<Trip> trips = tripRepository.findAllByOrderByDepartureTimeAsc();
        return toResponses(trips);
    }

    public TripDtos.TripResponse getTrip(UUID tripId) {
        Trip trip = resolveTrip(tripId);
        return toResponse(trip, loadTripImages(tripId));
    }

    public List<TripDtos.TripResponse> searchTrips(String from, String to, LocalDate date, String type) {
        List<Trip> filteredTrips = tripRepository.findAllByOrderByDepartureTimeAsc().stream()
            .filter(trip -> matchesLocation(from, trip.getFromLocation()))
            .filter(trip -> matchesLocation(to, trip.getToLocation()))
            .filter(trip -> date == null || trip.getDepartureTime().toLocalDate().isEqual(date))
            .filter(trip -> type == null || type.isBlank() || trip.getTripType().equalsIgnoreCase(type.trim()))
            .toList();

        return toResponses(filteredTrips);
    }

    public List<TripDtos.TripImageResponse> listTripImages(UUID tripId) {
        resolveTrip(tripId);
        return loadTripImages(tripId);
    }

    public TripDtos.TripImageContentResponse getTripImageContent(UUID tripId, UUID imageId) {
        TripImage image = tripImageRepository.findByIdAndTripId(imageId, tripId)
            .orElseThrow(() -> ExceptionFactory.notFound("Trip image not found."));

        return new TripDtos.TripImageContentResponse(image.getFileName(), image.getContentType(), image.getContent());
    }

    @Transactional
    public TripDtos.TripResponse createTrip(TripDtos.TripRequest request) {
        Trip trip = new Trip();
        applyTrip(trip, request);
        tripRepository.save(trip);

        TripDtos.TripResponse response = toResponse(trip, List.of());
        tripEventPublisher.publish("CREATED", response);
        return response;
    }

    @Transactional
    public TripDtos.TripResponse updateTrip(UUID tripId, TripDtos.TripRequest request) {
        Trip trip = resolveTrip(tripId);
        applyTrip(trip, request);

        TripDtos.TripResponse response = toResponse(trip, loadTripImages(tripId));
        tripEventPublisher.publish("UPDATED", response);
        return response;
    }

    @Transactional
    public TripDtos.TripImageResponse uploadTripImage(UUID tripId, MultipartFile file, Integer displayOrder) {
        Trip trip = resolveTrip(tripId);

        if (file == null || file.isEmpty()) {
            throw ExceptionFactory.badRequest("Image file is required.");
        }

        if (tripImageRepository.countByTripId(tripId) >= MAX_IMAGES_PER_TRIP) {
            throw ExceptionFactory.conflict("Trip image limit reached.");
        }

        String contentType = normalizeContentType(file.getContentType());
        if (file.getSize() > MAX_IMAGE_SIZE_BYTES) {
            throw ExceptionFactory.badRequest("Image file size must be less than or equal to 5MB.");
        }

        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException exception) {
            throw ExceptionFactory.badRequest("Unable to read uploaded image.");
        }

        TripImage image = new TripImage();
        image.setTrip(trip);
        image.setFileName(normalizeFileName(file.getOriginalFilename()));
        image.setContentType(contentType);
        image.setSizeBytes(file.getSize());
        image.setDisplayOrder(resolveDisplayOrder(tripId, displayOrder));
        image.setContent(content);

        tripImageRepository.save(image);

        TripDtos.TripResponse updatedTripResponse = toResponse(trip, loadTripImages(tripId));
        tripEventPublisher.publish("UPDATED", updatedTripResponse);

        return toImageResponse(image);
    }

    @Transactional
    public void deleteTrip(UUID tripId) {
        Trip trip = resolveTrip(tripId);
        TripDtos.TripResponse response = toResponse(trip, loadTripImages(tripId));
        tripRepository.delete(trip);
        tripEventPublisher.publish("DELETED", response);
    }

    @Transactional
    public void deleteTripImage(UUID tripId, UUID imageId) {
        resolveTrip(tripId);

        TripImage image = tripImageRepository.findByIdAndTripId(imageId, tripId)
            .orElseThrow(() -> ExceptionFactory.notFound("Trip image not found."));

        tripImageRepository.delete(image);

        Trip trip = resolveTrip(tripId);
        TripDtos.TripResponse updatedTripResponse = toResponse(trip, loadTripImages(tripId));
        tripEventPublisher.publish("UPDATED", updatedTripResponse);
    }

    private Trip resolveTrip(UUID tripId) {
        return tripRepository.findById(tripId)
            .orElseThrow(() -> ExceptionFactory.notFound("Trip not found."));
    }

    private void applyTrip(Trip trip, TripDtos.TripRequest request) {
        if (request.arrivalTime().isBefore(request.departureTime())) {
            throw ExceptionFactory.badRequest("Arrival time must be after departure time.");
        }
        if (request.fromLocationId().equals(request.toLocationId())) {
            throw ExceptionFactory.badRequest("Origin and destination must be different.");
        }
        Provider provider = providerRepository.findById(request.providerId())
            .orElseThrow(() -> ExceptionFactory.notFound("Provider not found."));
        Location fromLocation = locationRepository.findById(request.fromLocationId())
            .orElseThrow(() -> ExceptionFactory.notFound("Origin location not found."));
        Location toLocation = locationRepository.findById(request.toLocationId())
            .orElseThrow(() -> ExceptionFactory.notFound("Destination location not found."));

        trip.setProvider(provider);
        trip.setTripType(request.tripType().trim().toUpperCase(Locale.ROOT));
        trip.setFromLocation(fromLocation);
        trip.setToLocation(toLocation);
        trip.setDepartureTime(request.departureTime());
        trip.setArrivalTime(request.arrivalTime());
        trip.setPrice(request.price());
        trip.setStatus(request.status().trim().toUpperCase(Locale.ROOT));
    }

    private int resolveDisplayOrder(UUID tripId, Integer requestedDisplayOrder) {
        if (requestedDisplayOrder != null) {
            if (requestedDisplayOrder < 0) {
                throw ExceptionFactory.badRequest("Display order must be zero or positive.");
            }
            return requestedDisplayOrder;
        }

        return tripImageRepository.findMaxDisplayOrderByTripId(tripId)
            .map(value -> value + 1)
            .orElse(0);
    }

    private String normalizeContentType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            throw ExceptionFactory.badRequest("Image content type is required.");
        }

        String normalized = contentType.trim().toLowerCase(Locale.ROOT);
        if (!normalized.startsWith("image/")) {
            throw ExceptionFactory.badRequest("Only image files are supported.");
        }

        return normalized;
    }

    private String normalizeFileName(String originalFileName) {
        String normalized = originalFileName == null ? "" : originalFileName.replace('\\', '/');
        int slashIndex = normalized.lastIndexOf('/');
        if (slashIndex >= 0) {
            normalized = normalized.substring(slashIndex + 1);
        }

        normalized = normalized.trim();
        if (normalized.isBlank()) {
            normalized = "trip-image-" + System.currentTimeMillis();
        }

        if (normalized.length() > 255) {
            normalized = normalized.substring(0, 255);
        }

        return normalized;
    }

    private boolean matchesLocation(String keyword, Location location) {
        if (keyword == null || keyword.isBlank()) {
            return true;
        }
        String normalized = keyword.trim().toLowerCase(Locale.ROOT);
        return contains(location.getName(), normalized)
            || contains(location.getCity(), normalized)
            || contains(location.getCountry(), normalized);
    }

    private boolean contains(String value, String keyword) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(keyword);
    }

    private List<TripDtos.TripResponse> toResponses(List<Trip> trips) {
        if (trips.isEmpty()) {
            return List.of();
        }

        List<UUID> tripIds = trips.stream().map(Trip::getId).toList();
        Map<UUID, List<TripDtos.TripImageResponse>> imagesByTripId = tripImageRepository.findSummariesByTripIds(tripIds)
            .stream()
            .collect(Collectors.groupingBy(
                TripImageSummaryProjection::getTripId,
                Collectors.mapping(this::toImageResponse, Collectors.toList())
            ));

        return trips.stream()
            .map(trip -> toResponse(trip, imagesByTripId.getOrDefault(trip.getId(), List.of())))
            .toList();
    }

    private List<TripDtos.TripImageResponse> loadTripImages(UUID tripId) {
        return tripImageRepository.findSummariesByTripId(tripId)
            .stream()
            .map(this::toImageResponse)
            .toList();
    }

    private TripDtos.TripResponse toResponse(Trip trip, List<TripDtos.TripImageResponse> images) {
        return new TripDtos.TripResponse(
            trip.getId(),
            new TripDtos.TripProviderResponse(trip.getProvider().getId(), trip.getProvider().getName(), trip.getProvider().getStatus()),
            trip.getTripType(),
            new TripDtos.TripLocationResponse(
                trip.getFromLocation().getId(),
                trip.getFromLocation().getName(),
                trip.getFromLocation().getCity(),
                trip.getFromLocation().getCountry(),
                trip.getFromLocation().getLocationType()
            ),
            new TripDtos.TripLocationResponse(
                trip.getToLocation().getId(),
                trip.getToLocation().getName(),
                trip.getToLocation().getCity(),
                trip.getToLocation().getCountry(),
                trip.getToLocation().getLocationType()
            ),
            trip.getDepartureTime(),
            trip.getArrivalTime(),
            trip.getPrice(),
            trip.getStatus(),
            images,
            trip.getCreatedAt(),
            trip.getUpdatedAt()
        );
    }

    private TripDtos.TripImageResponse toImageResponse(TripImageSummaryProjection image) {
        return new TripDtos.TripImageResponse(
            image.getId(),
            image.getFileName(),
            image.getContentType(),
            image.getSizeBytes() == null ? 0L : image.getSizeBytes(),
            image.getDisplayOrder() == null ? 0 : image.getDisplayOrder(),
            buildImageContentUrl(image.getTripId(), image.getId()),
            image.getCreatedAt()
        );
    }

    private TripDtos.TripImageResponse toImageResponse(TripImage image) {
        return new TripDtos.TripImageResponse(
            image.getId(),
            image.getFileName(),
            image.getContentType(),
            image.getSizeBytes(),
            image.getDisplayOrder(),
            buildImageContentUrl(image.getTrip().getId(), image.getId()),
            image.getCreatedAt()
        );
    }

    private String buildImageContentUrl(UUID tripId, UUID imageId) {
        return "/api/v1/trips/" + tripId + "/images/" + imageId + "/content";
    }
}
