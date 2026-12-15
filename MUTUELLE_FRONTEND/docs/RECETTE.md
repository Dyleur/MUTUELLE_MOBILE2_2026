# Recette du frontend — 15/12/2026

**Environnement** :
- backend `mutuelle_web/Backend_Mutuelle`, lancé par `demarrer_backend.sh` (sauvegarde préalable dans `../backups/`) ;
- base `mutuelle_db_test` : 60 membres, 37 prêts, exercice 2026, migrations V1 à V30 ;
- frontend construit avec `npx expo export --platform web` et servi sur `http://localhost:19006` ;
- parcours automatisé dans Chrome (protocole DevTools), à 1280 px (bureau) et 390 px (téléphone).

**Aucune écriture n'a été faite pendant la recette.** Les formulaires sont ouverts puis fermés, sans être envoyés.

## Résultat : 23 écrans parcourus, aucun blocage

| # | Parcours | Vérifié | Capture |
|---|---|---|---|
| 1 | Page de connexion (bureau) | Design, choix Responsable / Membre, adresse du serveur affichée | `01-connexion-bureau.png` |
| 2 | Connexion du Trésorier | Refusée : « Poste non pris en charge par cette application » | `02-tresorier-refuse.png` |
| 3 | SG — Accueil | Chiffres du serveur : trésor 19 186 064 FCFA, 60 membres (49 actifs), 37 emprunts (44 520 000 FCFA), anneau des états | `03-sg-accueil.png` |
| 4 | SG — Gestion (hub) | 13 fonctions ; Sessions et Renflouement marquées « En attente de contrat » | `04-sg-gestion-hub.png` |
| 5 | SG — Membres | Liste, recherche, filtres par état, compte actif ou désactivé | `05-sg-membres.png` |
| 6 | SG — Fiche membre | Solde, intérêts, dettes (`/dettes`), coordonnées, boutons Modifier / Désactiver | `06-sg-fiche-membre.png` |
| 7 | SG — Épargne | Caisse Épargne, versements à valider, retraits à décider | `07-sg-epargne.png` |
| 8 | SG — Formulaire de dépôt | Sélecteur de membre et montant ; une confirmation est demandée avant tout envoi | `08-sg-formulaire-depot.png` |
| 9 | SG — Emprunts | Encours 44 520 000 FCFA, 37 prêts, échéances | `09-sg-emprunts.png` |
| 10 | SG — Rapports financiers | Bilan global calculé par le serveur, export disponible | `10-sg-bilans.png` |
| 11 | SG — Paramètres | Cotisations, emprunts, renflouement, caisses | `11-sg-parametres.png` |
| 12 | SG — Sessions | Routes attendues, badge « En attente de contrat », aucun appel | `12-sg-sessions-attente.png` |
| 13 | Déconnexion | Fenêtre de confirmation (ConfirmDialog) | `13-deconnexion-confirmation.png` |
| 14 | Président — Tableau de bord | Mêmes chiffres, mention « Lecture seule », aucun bouton « Nouvelle opération » | `14-pr-tableau-de-bord.png` |
| 15 | Président — Consultation | Hub en lecture seule | `15-pr-consultation.png` |
| 16 | Président — Membres | Bouton « Ajouter un membre » **absent** (vérifié automatiquement) | `16-pr-membres.png` |
| 17 | Membre — Accueil (téléphone) | Épargne 2 520 160 FCFA, intérêts, emprunt en cours, dettes ; 4 onglets en bas | `17-mb-accueil-telephone.png` |
| 18 | Membre — Historique (téléphone) | `/api/operations/membre/{id}` (journal vide : message d'état vide) | `18-mb-historique-telephone.png` |
| 19 | Membre — Profil (téléphone) | Identité, mot de passe, changement d'adresse | `19-mb-profil-telephone.png` |
| 20 | Menu tiroir (téléphone) | Navigation de l'espace membre, exercice en cours | `20-mb-tiroir-telephone.png` |
| 21 | SG — Accueil (téléphone) | Cartes empilées, onglets Accueil · Gestion · Assistant · Profil | `21-sg-accueil-telephone.png` |
| 22 | SG — Gestion (téléphone) | Hub sur une colonne | `22-sg-gestion-telephone.png` |
| 23 | SG — Membres (téléphone) | Tableau converti en cartes, filtres qui passent à la ligne | `23-sg-membres-telephone.png` |

## Corrigé pendant la recette
- Sur téléphone, les filtres de statut des membres débordaient de l'écran : ils passent désormais à la ligne.

## Limites connues
- Le backend ne délivre pas de jeton à la connexion. La séparation Secrétaire générale / Président est donc appliquée par l'interface ; le serveur, lui, accepte toutes les requêtes.
- Sessions, renflouement et assistant attendent leurs routes côté serveur (badge « En attente de contrat »).
- Le journal des opérations est vide sur cette base : l'historique et les « dernières opérations » se rempliront avec les premières opérations validées.
- La recette sur un vrai téléphone (Expo Go) reste à faire. Les captures « téléphone » ont été prises dans le navigateur, à la largeur d'un téléphone.
- Les écritures (dépôt, prêt, validation…) n'ont pas été exécutées, pour ne pas modifier les données. Elles suivent toutes la même chaîne : confirmation, appel, relecture, message de succès.
