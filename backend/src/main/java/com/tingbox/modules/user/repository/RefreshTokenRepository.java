package com.tingbox.modules.user.repository;

import com.tingbox.modules.user.domain.RefreshToken;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    List<RefreshToken> findByUserIdAndRevokedFalse(UUID userId);

    long deleteByExpiredAtBefore(Instant threshold);
}
