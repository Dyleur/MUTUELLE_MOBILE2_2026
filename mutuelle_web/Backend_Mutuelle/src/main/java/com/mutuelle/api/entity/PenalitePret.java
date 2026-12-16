package com.mutuelle.api.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "penalites_pret", uniqueConstraints = @UniqueConstraint(
        name = "uq_penalite_pret", columnNames = "pret_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PenalitePret {
    @Id
    @Column(name = "id", length = 36, nullable = false)
    private String id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JsonIgnore
    @JoinColumn(name = "pret_id", nullable = false)
    private Pret pret;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JsonIgnore
    @JoinColumn(name = "exercice_id", nullable = false)
    private Exercice exercice;

    @Column(name = "montant", nullable = false, precision = 15, scale = 2)
    private BigDecimal montant;

    @Column(name = "date_application", nullable = false)
    private LocalDateTime dateApplication;

    @Column(name = "date_eligibilite", nullable = false)
    private LocalDateTime dateEligibilite;

    @Column(name = "session_id", length = 36)
    private String sessionId;

    @Column(name = "motif", nullable = false, length = 255)
    private String motif;
}
