package com.mutuelle.api.repository;

import com.mutuelle.api.entity.Sortie;
import com.mutuelle.api.entity.StatutSortie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.Collection;

import java.util.List;

@Repository
public interface SortieRepository extends JpaRepository<Sortie, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Sortie s where s.id = :id")
    Optional<Sortie> findByIdForUpdate(@Param("id") String id);

    boolean existsByMembreIdAndRaisonAndStatutIn(String membreId, String raison, Collection<StatutSortie> statuts);
    boolean existsByMembreIdAndRaisonAndStatutInAndIdNot(String membreId, String raison,
            Collection<StatutSortie> statuts, String id);
    List<Sortie> findByStatut(StatutSortie statut);
    List<Sortie> findByStatutOrderByDateSortieDesc(StatutSortie statut);
    List<Sortie> findByMembreId(String membreId);
    List<Sortie> findAllByOrderByDateSortieDesc();
    List<Sortie> findByMembreIdAndStatut(String membreId, StatutSortie statut);
}
