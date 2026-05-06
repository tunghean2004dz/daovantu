package com.tingbox.modules.provider.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "provider_endpoints")
public class ProviderEndpoint {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private Provider provider;

    @Column(name = "endpoint_type", nullable = false, length = 50)
    private String endpointType;

    @Column(name = "base_url", nullable = false, length = 255)
    private String baseUrl;

    @Column(name = "auth_config", columnDefinition = "TEXT")
    private String authConfig;

    @Column(nullable = false, length = 30)
    private String status;
}
