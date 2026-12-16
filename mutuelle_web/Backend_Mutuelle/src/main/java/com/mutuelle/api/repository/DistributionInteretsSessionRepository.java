package com.mutuelle.api.repository;

import com.mutuelle.api.entity.DistributionInteretsSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DistributionInteretsSessionRepository extends JpaRepository<DistributionInteretsSession, String> {
    boolean existsBySessionId(String sessionId);
    Optional<DistributionInteretsSession> findBySessionId(String sessionId);
}
