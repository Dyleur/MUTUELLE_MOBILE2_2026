package com.mutuelle.api.repository;

import com.mutuelle.api.entity.Pret;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.List;
import java.time.LocalDateTime;

@Repository
public interface PretRepository extends JpaRepository<Pret, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pret p where p.id = :id")
    Optional<Pret> findByIdForUpdate(@Param("id") String id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pret p where p.membre.id = :membreId and p.statut = :statut")
    List<Pret> findByMembreIdAndStatutForUpdate(@Param("membreId") String membreId, @Param("statut") String statut);

    List<Pret> findByMembreIdAndStatut(String membreId, String statut);
    List<Pret> findByMembreIdOrderByDatePretDesc(String membreId);
    List<Pret> findAllByOrderByDatePretDesc();
    boolean existsByStatut(String statut);
    boolean existsByMembreIdAndStatut(String membreId, String statut);

    @Query("select p from Pret p where p.sessionInteretId = :sessionId and p.dateDistributionInteret is null")
    List<Pret> findUndistributedBySession(@Param("sessionId") String sessionId);

    @Modifying
    @Query("update Pret p set p.dateDistributionInteret = :dateDistribution "
            + "where p.id in :pretIds and p.dateDistributionInteret is null")
    int markDistributed(@Param("pretIds") List<String> pretIds,
            @Param("dateDistribution") LocalDateTime dateDistribution);
}
