package com.mutuelle.api.dto;

import com.mutuelle.api.entity.Operation;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Écriture du journal telle qu'exposée par l'API (Contrat API-02 §8).
 *
 * <p>Champs du contrat : identifiant, type, sens, montant, membre, exercice,
 * session, référence et opération parente. L'entité de persistance n'est pas
 * renvoyée telle quelle, afin de ne pas exposer de relation non documentée.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OperationResponse {

    private String id;

    /** Valeur de {@link com.mutuelle.api.entity.TypeOperation}. */
    private String type;

    /** ENTREE ou SORTIE. */
    private String sens;

    /** INSCRIPTION, SOLIDARITE ou EPARGNE. */
    private String caisse;

    private BigDecimal montant;

    /** {@code null} pour une écriture de niveau mutuelle (agapè, intérêt retenu). */
    private String membreId;

    /** Nom affiché du membre, ou {@code null} si l'écriture n'est pas nominative. */
    private String membreNom;

    private String exerciceId;

    /** Référence de session, {@code null} tant qu'aucune session n'est rattachée. */
    private String sessionId;

    /** Nature de la ressource d'origine : versement, sortie, remboursement, pret. */
    private String referenceType;

    /** Identifiant de la ressource d'origine. */
    private String referenceId;

    /** Écriture parente éventuelle (règle métier 4.3.2). */
    private String operationParenteId;

    private String libelle;

    private LocalDateTime dateOperation;

    /** Projection fidèle de l'entité : aucune valeur n'est recalculée ici. */
    public static OperationResponse depuis(Operation operation) {
        if (operation == null) {
            return null;
        }
        String membreId = operation.getMembre() != null ? operation.getMembre().getId() : null;
        String membreNom = null;
        if (operation.getMembre() != null) {
            String prenom = operation.getMembre().getPrenom();
            String nom = operation.getMembre().getNom();
            membreNom = ((prenom != null ? prenom + " " : "") + (nom != null ? nom : "")).trim();
            if (membreNom.isEmpty()) {
                membreNom = operation.getMembre().getCouriel();
            }
        }
        return OperationResponse.builder()
                .id(operation.getId())
                .type(operation.getTypeOperation() != null ? operation.getTypeOperation().name() : null)
                .sens(operation.getSens() != null ? operation.getSens().name() : null)
                .caisse(operation.getCaisse() != null ? operation.getCaisse().name() : null)
                .montant(operation.getMontant())
                .membreId(membreId)
                .membreNom(membreNom)
                .exerciceId(operation.getExercice() != null ? operation.getExercice().getId() : null)
                .sessionId(operation.getSessionId())
                .referenceType(operation.getReferenceType())
                .referenceId(operation.getReferenceId())
                .operationParenteId(operation.getOperationParenteId())
                .libelle(operation.getLibelle())
                .dateOperation(operation.getDateOperation())
                .build();
    }
}
