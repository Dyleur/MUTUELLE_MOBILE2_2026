package com.mutuelle.api.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "parts_interets_session", uniqueConstraints = @UniqueConstraint(
        name = "uq_distribution_interets_membre", columnNames = {"distribution_id", "membre_id"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PartInteretsSession {
    @Id @Column(length = 36, nullable = false)
    private String id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "distribution_id", nullable = false)
    private DistributionInteretsSession distribution;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "membre_id", nullable = false)
    private Membre membre;
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal montant;
}
