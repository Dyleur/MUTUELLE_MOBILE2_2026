package com.mutuelle.api.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Écriture du journal des opérations (lot L16, table {@code operations}).
 *
 * <p>Une écriture représente un mouvement financier <strong>validé</strong> et
 * conservé de façon permanente. Elle n'est jamais modifiée ni supprimée après
 * son enregistrement : une correction se traduit par une écriture inverse.</p>
 *
 * <p>Le journal est la source unique de l'historique affiché aux membres et aux
 * responsables, ainsi que des bilans du lot L12.</p>
 */
@Entity
@Table(name = "operations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Operation {

    @Id
    @Column(name = "id", updatable = false, nullable = false, length = 36)
    private String id;

    @NotNull(message = "Le type d'opération est obligatoire")
    @Enumerated(EnumType.STRING)
    @Column(name = "type_operation", nullable = false, length = 30, updatable = false)
    private TypeOperation typeOperation;

    @NotNull(message = "Le sens de l'opération est obligatoire")
    @Enumerated(EnumType.STRING)
    @Column(name = "sens", nullable = false, length = 10, updatable = false)
    private SensOperation sens;

    @NotNull(message = "La caisse mouvementée est obligatoire")
    @Enumerated(EnumType.STRING)
    @Column(name = "caisse", nullable = false, length = 20, updatable = false)
    private CaisseOperation caisse;

    @NotNull(message = "Le montant de l'opération est obligatoire")
    @DecimalMin(value = "0.01", message = "Le montant de l'opération doit être strictement positif")
    @Column(name = "montant", nullable = false, precision = 15, scale = 2, updatable = false)
    private BigDecimal montant;

    /**
     * Membre concerné. {@code null} pour une écriture de niveau mutuelle :
     * agapè prélevé sur la caisse Inscription, intérêt retenu, surplus de
     * renflouement versé en caisse.
     */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "membre_id", updatable = false)
    private Membre membre;

    @NotNull(message = "L'exercice de rattachement est obligatoire")
    @JsonIgnore
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "exercice_id", nullable = false, updatable = false)
    private Exercice exercice;

    /**
     * Référence logique vers la session (lot L5). Volontairement sans clé
     * étrangère tant que la table des sessions n'est pas livrée.
     */
    @Column(name = "session_id", length = 36, updatable = false)
    private String sessionId;

    /** Nature de la ressource d'origine : versement, sortie, remboursement, pret. */
    @Column(name = "reference_type", length = 30, updatable = false)
    private String referenceType;

    /** Identifiant de la ressource d'origine, pour remonter jusqu'à la donnée persistée. */
    @Column(name = "reference_id", length = 36, updatable = false)
    private String referenceId;

    /** Écriture parente éventuelle (règle métier 4.3.2). */
    @Column(name = "operation_parente_id", length = 36, updatable = false)
    private String operationParenteId;

    @Column(name = "libelle", length = 255, updatable = false)
    private String libelle;

    @NotNull
    @Column(name = "date_operation", nullable = false, updatable = false)
    private LocalDateTime dateOperation;
}
