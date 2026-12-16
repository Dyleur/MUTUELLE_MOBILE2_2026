package com.mutuelle.api.repository;

import com.mutuelle.api.entity.PenalitePret;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PenalitePretRepository extends JpaRepository<PenalitePret, String> {
    boolean existsByPretId(String pretId);
    Optional<PenalitePret> findByPretId(String pretId);
    List<PenalitePret> findByPretIdOrderByDateApplicationDesc(String pretId);
}
