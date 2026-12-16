ALTER TABLE membres
    ADD COLUMN pin_hash VARCHAR(100) NULL,
    ADD COLUMN pin_tentatives INT NOT NULL DEFAULT 0,
    ADD COLUMN pin_verrouille_jusqua DATETIME NULL;
