package com.mutuelle.api.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "distributions_interets_session")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DistributionInteretsSession {
    @Id @Column(length = 36, nullable = false)
    private String id;
    @Column(name = "session_id", nullable = false, unique = true, length = 36)
    private String sessionId;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JsonIgnore
    @JoinColumn(name = "exercice_id", nullable = false)
    private Exercice exercice;
    @Column(name = "total_distribue", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalDistribue;
    @Column(name = "reliquat_caisse", nullable = false, precision = 15, scale = 2)
    private BigDecimal reliquatCaisse;
    @Column(name = "date_distribution", nullable = false)
    private LocalDateTime dateDistribution;
    @OneToMany(mappedBy = "distribution", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<PartInteretsSession> parts = new ArrayList<>();
}
