-- =====================================================================
-- V23 — Journal des opérations (lot L16, besoins BF-20, BF-21, BF-22)
-- Responsable : FOSSO STEPHANE
-- Référence   : Cadrage général DG-02 §8 (plan de migrations) et
--               Contrat API API-02 §6.10 (/api/operations).
--
-- Objet : table unique du journal des opérations financières VALIDÉES.
--         Chaque écriture est horodatée, typée, rattachée à sa caisse,
--         à son exercice, éventuellement à sa session et à son opération
--         parente. Elle est conservée de façon permanente (exigence de
--         traçabilité du rapport de référence).
--
-- Précaution : migration de STRUCTURE uniquement. Aucune donnée métier
--              n'est créée, modifiée ni supprimée (DG-02 §8, Interdiction).
--
-- Retour arrière :
--   DROP TABLE IF EXISTS operations;
--   DELETE FROM flyway_schema_history WHERE version = '23';
-- =====================================================================

CREATE TABLE operations (
    id                   VARCHAR(36)    NOT NULL,

    -- Nature de l'écriture. Catégorie « versement » du rapport =
    -- {INSCRIPTION, SOLIDARITE, EPARGNE} ; les autres valeurs reprennent
    -- une à une les catégories listées au programme PB-02 §11.5.
    type_operation       VARCHAR(30)    NOT NULL,

    -- Sens comptable : ENTREE (la mutuelle encaisse) / SORTIE (elle décaisse).
    sens                 VARCHAR(10)    NOT NULL,

    -- Caisse mouvementée (règle métier 4.3.4). La base réelle distingue
    -- trois caisses (inscriptions, solidarites, epargnes) là où le rapport
    -- n'en nomme que deux : l'écart est inscrit au registre de décisions,
    -- aucune colonne existante n'est renommée ici.
    caisse               VARCHAR(20)    NOT NULL,

    montant              DECIMAL(15, 2) NOT NULL,

    -- Membre concerné. NULL pour une écriture de niveau mutuelle
    -- (agapè prélevé sur la caisse Inscription, intérêt retenu, surplus).
    membre_id            VARCHAR(36)        NULL,

    exercice_id          VARCHAR(36)    NOT NULL,

    -- Référence logique vers la session. Volontairement SANS clé étrangère :
    -- la table des sessions est livrée par le lot L5 (Nguegang Marius).
    -- Une migration ultérieure pourra ajouter la contrainte.
    session_id           VARCHAR(36)        NULL,

    -- Identifiant de la ressource d'origine (versement, sortie,
    -- remboursement, prêt...) : permet de remonter de l'historique
    -- affiché jusqu'à la donnée persistée.
    reference_type       VARCHAR(30)        NULL,
    reference_id         VARCHAR(36)        NULL,

    -- Écriture parente (règle 4.3.2 : une écriture parente, des écritures
    -- filles par mouvement).
    operation_parente_id VARCHAR(36)        NULL,

    libelle              VARCHAR(255)       NULL,

    date_operation       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_operations_membre
        FOREIGN KEY (membre_id) REFERENCES membres(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_operations_exercice
        FOREIGN KEY (exercice_id) REFERENCES exercices(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_operations_parente
        FOREIGN KEY (operation_parente_id) REFERENCES operations(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT chk_operations_montant CHECK (montant > 0.00),

    CONSTRAINT chk_operations_sens CHECK (sens IN ('ENTREE', 'SORTIE')),

    CONSTRAINT chk_operations_caisse CHECK (
        caisse IN ('INSCRIPTION', 'SOLIDARITE', 'EPARGNE')
    ),

    CONSTRAINT chk_operations_type CHECK (
        type_operation IN (
            'INSCRIPTION',
            'SOLIDARITE',
            'EPARGNE',
            'RETRAIT',
            'PRET',
            'REMBOURSEMENT',
            'AIDE',
            'AGAPE',
            'INTERET',
            'PENALITE',
            'RENFLOUEMENT'
        )
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Protection contre le rejeu : une opération validée ne peut être inscrite
-- qu'une seule fois pour un couple (type, ressource d'origine).
CREATE UNIQUE INDEX uk_operations_reference
    ON operations (type_operation, reference_type, reference_id);
