package com.mutuelle.api.entity;

/**
 * Sens comptable d'une écriture du journal (lot L16).
 *
 * <p>Une écriture n'est inscrite au journal que lorsque l'opération est
 * validée : une demande en attente ou refusée n'a aucun sens comptable
 * (Contrat API API-02 §6.10).</p>
 */
public enum SensOperation {

    /** La mutuelle encaisse : la caisse concernée augmente. */
    ENTREE,

    /** La mutuelle décaisse : la caisse concernée diminue. */
    SORTIE
}
