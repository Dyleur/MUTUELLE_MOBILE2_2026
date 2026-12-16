-- L7/L8 additions after the official V21-V30 migrations.
ALTER TABLE prets
    ADD COLUMN montant_interet_retenu DECIMAL(15, 2) NULL,
    ADD COLUMN montant_verse DECIMAL(15, 2) NULL,
    ADD COLUMN session_interet_id VARCHAR(36) NULL,
    ADD COLUMN date_distribution_interet DATETIME NULL;

ALTER TABLE remboursements
    ADD COLUMN motif_refus VARCHAR(255) NULL;

ALTER TABLE remboursements
    DROP CHECK chk_remboursements_statut,
    ADD CONSTRAINT chk_remboursements_statut CHECK (statut IN (
        'en_attente_tr',
        'valide_tr',
        'refuse_tr'
    ));

ALTER TABLE sorties
    DROP CHECK chk_sorties_statut,
    ADD CONSTRAINT chk_sorties_statut CHECK (statut IN (
        'en_attente_secretaire_general',
        'en_attente_tresorier',
        'accepte_par_sg_refuse_par_tr',
        'accepte_par_sg_accepte_par_tr',
        'accepte_par_secretaire_general',
        'refuse_par_sg_accepte_par_tr',
        'refuse_par_sg_refuse_par_tr',
        'recue_par_membre'
    ));

CREATE INDEX idx_remboursements_pret_statut
    ON remboursements (pret_id, statut);

CREATE TABLE penalites_pret (
    id VARCHAR(36) NOT NULL,
    pret_id VARCHAR(36) NOT NULL,
    exercice_id VARCHAR(36) NOT NULL,
    montant DECIMAL(15, 2) NOT NULL,
    date_application DATETIME NOT NULL,
    date_eligibilite DATETIME NOT NULL,
    session_id VARCHAR(36) NULL,
    motif VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_penalite_pret UNIQUE (pret_id),
    CONSTRAINT chk_penalite_pret_montant CHECK (montant > 0.00),
    CONSTRAINT fk_penalite_pret_pret FOREIGN KEY (pret_id)
        REFERENCES prets(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_penalite_pret_exercice FOREIGN KEY (exercice_id)
        REFERENCES exercices(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE distributions_interets_session (
    id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL,
    exercice_id VARCHAR(36) NOT NULL,
    total_distribue DECIMAL(15, 2) NOT NULL,
    reliquat_caisse DECIMAL(15, 2) NOT NULL,
    date_distribution DATETIME NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_distribution_interets_session UNIQUE (session_id),
    CONSTRAINT chk_distribution_interets_total CHECK (total_distribue >= 0.00),
    CONSTRAINT chk_distribution_interets_reliquat CHECK (reliquat_caisse >= 0.00),
    CONSTRAINT fk_distribution_interets_exercice FOREIGN KEY (exercice_id)
        REFERENCES exercices(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE parts_interets_session (
    id VARCHAR(36) NOT NULL,
    distribution_id VARCHAR(36) NOT NULL,
    membre_id VARCHAR(36) NOT NULL,
    montant DECIMAL(15, 2) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_distribution_interets_membre UNIQUE (distribution_id, membre_id),
    CONSTRAINT chk_part_interets_montant CHECK (montant > 0.00),
    CONSTRAINT fk_part_interets_distribution FOREIGN KEY (distribution_id)
        REFERENCES distributions_interets_session(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_part_interets_membre FOREIGN KEY (membre_id)
        REFERENCES membres(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
