ALTER TABLE membres
    ADD COLUMN actif BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN couriel_en_attente VARCHAR(255) NULL,
    ADD COLUMN code_confirmation_couriel VARCHAR(255) NULL,
    ADD COLUMN expiration_confirmation_couriel DATETIME NULL,
    ADD UNIQUE KEY uq_membres_couriel_en_attente (couriel_en_attente);
