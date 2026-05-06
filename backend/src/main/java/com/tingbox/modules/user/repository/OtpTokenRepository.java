package com.tingbox.modules.user.repository;

import com.tingbox.modules.user.domain.OtpToken;
import com.tingbox.modules.user.domain.OtpType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpTokenRepository extends JpaRepository<OtpToken, UUID> {

    List<OtpToken> findByUserIdAndTypeAndUsedFalse(UUID userId, OtpType type);

    Optional<OtpToken> findFirstByUserIdAndTypeAndOtpCodeAndUsedFalseOrderByCreatedAtDesc(UUID userId, OtpType type, String otpCode);

    long countByUserIdAndTypeAndUsedFalseAndExpiredAtAfter(UUID userId, OtpType type, Instant now);
}
