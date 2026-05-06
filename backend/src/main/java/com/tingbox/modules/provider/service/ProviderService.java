package com.tingbox.modules.provider.service;

import com.tingbox.common.exception.ExceptionFactory;
import com.tingbox.modules.provider.domain.Provider;
import com.tingbox.modules.provider.domain.ProviderEndpoint;
import com.tingbox.modules.provider.dto.ProviderDtos;
import com.tingbox.modules.provider.repository.ProviderEndpointRepository;
import com.tingbox.modules.provider.repository.ProviderRepository;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProviderService {

    private final ProviderRepository providerRepository;
    private final ProviderEndpointRepository endpointRepository;

    public List<ProviderDtos.ProviderResponse> listProviders() {
        return providerRepository.findAllByOrderByNameAsc().stream().map(this::toResponse).toList();
    }

    public ProviderDtos.ProviderResponse getProvider(UUID providerId) {
        return toResponse(resolveProvider(providerId));
    }

    @Transactional
    public ProviderDtos.ProviderResponse createProvider(ProviderDtos.ProviderRequest request) {
        Provider provider = new Provider();
        applyProvider(provider, request);
        providerRepository.save(provider);
        return toResponse(provider);
    }

    @Transactional
    public ProviderDtos.ProviderResponse updateProvider(UUID providerId, ProviderDtos.ProviderRequest request) {
        Provider provider = resolveProvider(providerId);
        applyProvider(provider, request);
        return toResponse(provider);
    }

    @Transactional
    public void deleteProvider(UUID providerId) {
        providerRepository.delete(resolveProvider(providerId));
    }

    public List<ProviderDtos.ProviderEndpointResponse> listEndpoints(UUID providerId) {
        resolveProvider(providerId);
        return endpointRepository.findByProviderIdOrderByEndpointTypeAsc(providerId).stream().map(this::toEndpointResponse).toList();
    }

    @Transactional
    public ProviderDtos.ProviderEndpointResponse createEndpoint(UUID providerId, ProviderDtos.ProviderEndpointRequest request) {
        Provider provider = resolveProvider(providerId);
        ProviderEndpoint endpoint = new ProviderEndpoint();
        endpoint.setProvider(provider);
        applyEndpoint(endpoint, request);
        endpointRepository.save(endpoint);
        return toEndpointResponse(endpoint);
    }

    @Transactional
    public ProviderDtos.ProviderEndpointResponse updateEndpoint(UUID providerId, UUID endpointId, ProviderDtos.ProviderEndpointRequest request) {
        resolveProvider(providerId);
        ProviderEndpoint endpoint = endpointRepository.findByIdAndProviderId(endpointId, providerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Provider endpoint not found."));
        applyEndpoint(endpoint, request);
        return toEndpointResponse(endpoint);
    }

    @Transactional
    public void deleteEndpoint(UUID providerId, UUID endpointId) {
        resolveProvider(providerId);
        ProviderEndpoint endpoint = endpointRepository.findByIdAndProviderId(endpointId, providerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Provider endpoint not found."));
        endpointRepository.delete(endpoint);
    }

    private Provider resolveProvider(UUID providerId) {
        return providerRepository.findById(providerId)
            .orElseThrow(() -> ExceptionFactory.notFound("Provider not found."));
    }

    private void applyProvider(Provider provider, ProviderDtos.ProviderRequest request) {
        provider.setName(request.name().trim());
        provider.setTaxCode(normalize(request.taxCode()));
        provider.setPhone(normalize(request.phone()));
        provider.setEmail(normalize(request.email()));
        provider.setAddress(normalize(request.address()));
        provider.setStatus(request.status().trim().toUpperCase());
    }

    private void applyEndpoint(ProviderEndpoint endpoint, ProviderDtos.ProviderEndpointRequest request) {
        endpoint.setEndpointType(request.endpointType().trim().toUpperCase());
        endpoint.setBaseUrl(request.baseUrl().trim());
        endpoint.setAuthConfig(normalize(request.authConfig()));
        endpoint.setStatus(request.status().trim().toUpperCase());
    }

    private ProviderDtos.ProviderResponse toResponse(Provider provider) {
        return new ProviderDtos.ProviderResponse(
            provider.getId(),
            provider.getName(),
            provider.getTaxCode(),
            provider.getPhone(),
            provider.getEmail(),
            provider.getAddress(),
            provider.getStatus(),
            endpointRepository.findByProviderIdOrderByEndpointTypeAsc(provider.getId()).stream().map(this::toEndpointResponse).toList(),
            provider.getCreatedAt(),
            provider.getUpdatedAt()
        );
    }

    private ProviderDtos.ProviderEndpointResponse toEndpointResponse(ProviderEndpoint endpoint) {
        return new ProviderDtos.ProviderEndpointResponse(
            endpoint.getId(),
            endpoint.getEndpointType(),
            endpoint.getBaseUrl(),
            endpoint.getAuthConfig(),
            endpoint.getStatus()
        );
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
