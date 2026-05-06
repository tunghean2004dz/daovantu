package com.tingbox.modules.location.service;

import com.tingbox.common.exception.ExceptionFactory;
import com.tingbox.modules.location.domain.Location;
import com.tingbox.modules.location.domain.LocationCode;
import com.tingbox.modules.location.dto.LocationDtos;
import com.tingbox.modules.location.repository.LocationCodeRepository;
import com.tingbox.modules.location.repository.LocationRepository;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LocationService {

    private final LocationRepository locationRepository;
    private final LocationCodeRepository codeRepository;

    public List<LocationDtos.LocationResponse> listLocations() {
        return locationRepository.findAllByOrderByNameAsc().stream().map(this::toResponse).toList();
    }

    public LocationDtos.LocationResponse getLocation(UUID locationId) {
        return toResponse(resolveLocation(locationId));
    }

    @Transactional
    public LocationDtos.LocationResponse createLocation(LocationDtos.LocationRequest request) {
        Location location = new Location();
        applyLocation(location, request);
        locationRepository.save(location);
        return toResponse(location);
    }

    @Transactional
    public LocationDtos.LocationResponse updateLocation(UUID locationId, LocationDtos.LocationRequest request) {
        Location location = resolveLocation(locationId);
        applyLocation(location, request);
        return toResponse(location);
    }

    @Transactional
    public void deleteLocation(UUID locationId) {
        locationRepository.delete(resolveLocation(locationId));
    }

    public List<LocationDtos.LocationCodeResponse> listCodes(UUID locationId) {
        resolveLocation(locationId);
        return codeRepository.findByLocationIdOrderByCodeTypeAsc(locationId).stream().map(this::toCodeResponse).toList();
    }

    @Transactional
    public LocationDtos.LocationCodeResponse createCode(UUID locationId, LocationDtos.LocationCodeRequest request) {
        Location location = resolveLocation(locationId);
        LocationCode code = new LocationCode();
        code.setLocation(location);
        applyCode(code, request);
        codeRepository.save(code);
        return toCodeResponse(code);
    }

    @Transactional
    public LocationDtos.LocationCodeResponse updateCode(UUID locationId, UUID codeId, LocationDtos.LocationCodeRequest request) {
        resolveLocation(locationId);
        LocationCode code = codeRepository.findByIdAndLocationId(codeId, locationId)
            .orElseThrow(() -> ExceptionFactory.notFound("Location code not found."));
        applyCode(code, request);
        return toCodeResponse(code);
    }

    @Transactional
    public void deleteCode(UUID locationId, UUID codeId) {
        resolveLocation(locationId);
        LocationCode code = codeRepository.findByIdAndLocationId(codeId, locationId)
            .orElseThrow(() -> ExceptionFactory.notFound("Location code not found."));
        codeRepository.delete(code);
    }

    private Location resolveLocation(UUID locationId) {
        return locationRepository.findById(locationId)
            .orElseThrow(() -> ExceptionFactory.notFound("Location not found."));
    }

    private void applyLocation(Location location, LocationDtos.LocationRequest request) {
        location.setName(request.name().trim());
        location.setLocationType(request.locationType().trim().toUpperCase());
        location.setCountry(normalize(request.country()));
        location.setCity(normalize(request.city()));
        location.setStatus(request.status().trim().toUpperCase());
    }

    private void applyCode(LocationCode code, LocationDtos.LocationCodeRequest request) {
        code.setCodeType(request.codeType().trim().toUpperCase());
        code.setCodeValue(request.codeValue().trim().toUpperCase());
    }

    private LocationDtos.LocationResponse toResponse(Location location) {
        return new LocationDtos.LocationResponse(
            location.getId(),
            location.getName(),
            location.getLocationType(),
            location.getCountry(),
            location.getCity(),
            location.getStatus(),
            codeRepository.findByLocationIdOrderByCodeTypeAsc(location.getId()).stream().map(this::toCodeResponse).toList(),
            location.getCreatedAt(),
            location.getUpdatedAt()
        );
    }

    private LocationDtos.LocationCodeResponse toCodeResponse(LocationCode code) {
        return new LocationDtos.LocationCodeResponse(code.getId(), code.getCodeType(), code.getCodeValue());
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
