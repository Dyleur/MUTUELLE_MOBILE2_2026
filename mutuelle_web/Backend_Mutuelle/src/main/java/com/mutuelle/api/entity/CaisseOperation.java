package com.mutuelle.api.entity;

/**
 * Caisse mouvementée par une écriture du journal (règle métier 4.3.4).
 *
 * <p>Le rapport de référence nomme deux caisses : la caisse Épargne, qui
 * finance exclusivement les prêts, et la caisse Inscription, qui couvre les
 * dépenses courantes dont les agapès. La base réelle en expose une
 * troisième, {@link #SOLIDARITE} ({@code parametres_generaux.caisse_solidarites}),
 * qui porte les tranches de solidarité et les assistances versées.</p>
 *
 * <p>L'écart est inscrit au registre de décisions : aucune colonne existante
 * n'est renommée et aucune caisse n'est fusionnée sans migration dédiée
 * (Cadrage DG-02 §18, point 6).</p>
 */
public enum CaisseOperation {

    /** Caisse Inscription : adhésions, agapès, renflouements. */
    INSCRIPTION,

    /** Caisse Solidarité : tranches de solidarité et assistances versées. */
    SOLIDARITE,

    /** Caisse Épargne : dépôts, retraits, prêts, remboursements, intérêts. */
    EPARGNE
}
