package com.mutuelle.api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Vue consolidée des trois dettes d'un membre (Contrat API-02 §8, besoin BF-21).
 *
 * <p>Les trois dettes sont exposées par une même ressource, sans confusion
 * entre elles : solidarité, renflouement et reste dû d'emprunt.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DettesResponse {

    private String membreId;

    /** Reste dû de solidarité, lu sur {@code membres.dette_solidarite}. */
    private BigDecimal detteSolidarite;

    /**
     * Reste dû de renflouement. La base réelle ne porte pas encore de table de
     * dette de renflouement : la valeur provient du journal (écritures
     * RENFLOUEMENT) dès que le lot L11 l'alimente, et vaut zéro sinon.
     */
    private BigDecimal detteRenflouement;

    /** Reste dû d'emprunt, somme des prêts non soldés du membre. */
    private BigDecimal detteEmprunt;

    /** Reste dû d'inscription, lu sur {@code membres.dette_inscription}. */
    private BigDecimal detteInscription;

    /** Somme des quatre postes ci-dessus. */
    private BigDecimal total;
}
