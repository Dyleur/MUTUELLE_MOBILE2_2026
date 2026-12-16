package com.mutuelle.api.repository;

import com.mutuelle.api.entity.Remboursement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;

@Repository
public interface RemboursementRepository extends JpaRepository<Remboursement, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Remboursement r where r.id = :id")
    Optional<Remboursement> findByIdForUpdate(@Param("id") String id);

    List<Remboursement> findByPretId(String pretId);
    List<Remboursement> findByPretIdAndStatut(String pretId, String statut);
    List<Remboursement> findByStatut(String statut);

    @Query("SELECT COALESCE(SUM(r.montant), 0.00) FROM Remboursement r WHERE r.pret.id = :pretId AND r.statut = :statut")
    BigDecimal sumMontantByPretIdAndStatut(@Param("pretId") String pretId, @Param("statut") String statut);

    @Query("SELECT COALESCE(SUM(r.montant), 0.00) FROM Remboursement r WHERE r.pret.id = :pretId AND r.statut = 'valide_tr'")
    BigDecimal sumValidatedByPretId(@Param("pretId") String pretId);

    @Query("SELECT COALESCE(SUM(r.montant), 0.00) FROM Remboursement r WHERE r.pret.id = :pretId AND r.statut = 'en_attente_tr'")
    BigDecimal sumPendingByPretId(@Param("pretId") String pretId);
}
