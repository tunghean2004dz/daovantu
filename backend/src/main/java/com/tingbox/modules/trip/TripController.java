package com.tingbox.modules.trip;

import com.tingbox.common.api.ApiResponse;
import com.tingbox.modules.trip.dto.TripDtos;
import com.tingbox.modules.trip.service.TripService;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    @GetMapping
    public ApiResponse<List<TripDtos.TripResponse>> list() {
        return ApiResponse.ok("Trips loaded successfully.", tripService.listTrips());
    }

    @GetMapping("/search")
    public ApiResponse<List<TripDtos.TripResponse>> search(
        @RequestParam(required = false) String from,
        @RequestParam(required = false) String to,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
        @RequestParam(required = false) String type
    ) {
        return ApiResponse.ok("Trips searched successfully.", tripService.searchTrips(from, to, date, type));
    }

    @GetMapping("/{id}")
    public ApiResponse<TripDtos.TripResponse> detail(@PathVariable UUID id) {
        return ApiResponse.ok("Trip loaded successfully.", tripService.getTrip(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<TripDtos.TripResponse> create(@Valid @RequestBody TripDtos.TripRequest request) {
        return ApiResponse.created("Trip created successfully.", tripService.createTrip(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<TripDtos.TripResponse> update(@PathVariable UUID id, @Valid @RequestBody TripDtos.TripRequest request) {
        return ApiResponse.ok("Trip updated successfully.", tripService.updateTrip(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        tripService.deleteTrip(id);
        return ApiResponse.ok("Trip deleted successfully.", null);
    }

    @GetMapping("/{tripId}/images")
    public ApiResponse<List<TripDtos.TripImageResponse>> listImages(@PathVariable UUID tripId) {
        return ApiResponse.ok("Trip images loaded successfully.", tripService.listTripImages(tripId));
    }

    @GetMapping("/{tripId}/images/{imageId}/content")
    public ResponseEntity<byte[]> imageContent(@PathVariable UUID tripId, @PathVariable UUID imageId) {
        TripDtos.TripImageContentResponse image = tripService.getTripImageContent(tripId, imageId);
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (image.contentType() != null && !image.contentType().isBlank()) {
            mediaType = MediaType.parseMediaType(image.contentType());
        }

        String fileName = image.fileName() == null || image.fileName().isBlank() ? "trip-image" : image.fileName();

        return ResponseEntity.ok()
            .contentType(mediaType)
            .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename(fileName, StandardCharsets.UTF_8).build().toString())
            .body(image.content());
    }

    @PostMapping(value = "/{tripId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<TripDtos.TripImageResponse> uploadImage(
        @PathVariable UUID tripId,
        @RequestParam("file") MultipartFile file,
        @RequestParam(required = false) Integer displayOrder
    ) {
        return ApiResponse.created("Trip image uploaded successfully.", tripService.uploadTripImage(tripId, file, displayOrder));
    }

    @DeleteMapping("/{tripId}/images/{imageId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ApiResponse<Void> deleteImage(@PathVariable UUID tripId, @PathVariable UUID imageId) {
        tripService.deleteTripImage(tripId, imageId);
        return ApiResponse.ok("Trip image deleted successfully.", null);
    }
}
