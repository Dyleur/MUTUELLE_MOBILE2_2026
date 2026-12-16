package com.mutuelle.api.repository;

import com.mutuelle.api.entity.ParametresGeneraux;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.Optional;

@Repository
public interface ParametresGenerauxRepository extends JpaRepository<ParametresGeneraux, String> {
    Optional<ParametresGeneraux> findBySingletonGuard(Byte singletonGuard);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ParametresGeneraux p where p.singletonGuard = :guard")
    Optional<ParametresGeneraux> findBySingletonGuardForUpdate(@Param("guard") Byte guard);
}
