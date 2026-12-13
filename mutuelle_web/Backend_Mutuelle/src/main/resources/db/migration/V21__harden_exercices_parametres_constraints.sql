-- Renforcer les invariants métier des exercices et des paramètres généraux.

ALTER TABLE parametres_generaux
    ADD CONSTRAINT chk_param_montant_inscription CHECK (montant_inscription >= 0),
    ADD CONSTRAINT chk_param_montant_solidarite CHECK (montant_solidarite >= 0),
    ADD CONSTRAINT chk_param_taux_interet CHECK (taux_interet_emprunts >= 0),
    ADD CONSTRAINT chk_param_penalite CHECK (montant_penalite_retard >= 0),
    ADD CONSTRAINT chk_param_facteur_emprunt CHECK (facteur_emprunt >= 1),
    ADD CONSTRAINT chk_param_duree_emprunt CHECK (duree_maximale_emprunt >= 1),
    ADD CONSTRAINT chk_param_mensualite CHECK (mensualite_renflouement >= 0),
    ADD CONSTRAINT chk_param_nb_mois CHECK (nb_mois_renflouement BETWEEN 1 AND 24),
    ADD CONSTRAINT chk_param_complement CHECK (complement_renflouement >= 0),
    ADD CONSTRAINT chk_param_forfait CHECK (forfait_renflouement >= 0);

CREATE INDEX idx_exercices_statut ON exercices(statut);
CREATE INDEX idx_exercices_date_ouverture ON exercices(date_ouverture);
