-- Pénalités de retard sur les emprunts (règle validée par la Secrétaire générale) :
-- tant qu'un emprunt n'est pas remboursé, une pénalité (parametres_generaux.montant_penalite_retard)
-- s'ajoute à son montant à rembourser à l'échéance, puis tous les 3 mois.
-- Ces colonnes mémorisent les pénalités déjà appliquées pour ne jamais les compter deux fois.
ALTER TABLE prets
    ADD COLUMN penalites_appliquees INT NOT NULL DEFAULT 0,
    ADD COLUMN date_derniere_penalite DATETIME NULL;
