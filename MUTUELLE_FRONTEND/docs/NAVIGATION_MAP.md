# Carte de navigation

| Espace | Rôle | Entrées (barre latérale ≥ 700 px, onglets en bas < 700 px) |
|---|---|---|
| Administration | Secrétaire générale | Accueil · Gestion (hub) · Assistant · Profil |
| Tableau de bord (lecture seule) | Président | Tableau de bord · Consultation (hub) · Assistant · Profil |
| Membre | Membre | Accueil · Historique · Assistant · Profil |

- L'espace découle du compte connecté (poste `SECRETAIRE_GENERAL` → administration, `PRESIDENT` → tableau de bord, connexion membre → espace membre). Aucun sélecteur de rôle.
- **Hub** (Gestion / Consultation) : membres, inscriptions, solidarité, épargne, emprunts, remboursements, assistance, sessions, exercices, renflouement, rapports financiers (bilans), historique, paramètres. Sur grand écran, ces fonctions sont aussi listées dans la barre latérale.
- Écrans empilés : lien « ← Retour » (`ScreenHeader variant="stack"`).
- Téléphone : bouton ☰ (tiroir latéral) + barre de 4 onglets.
- Déconnexion : Profil → « Se déconnecter » → `ConfirmDialog` → page de connexion.
- Président : mêmes écrans en lecture ; aucune action d'écriture proposée (refus « Droit insuffisant » si forcé).
- Sessions et renflouement : badge « En attente de contrat » (routes absentes du backend), aucun appel.

Fichiers : `src/navigation/RootNavigator.tsx`, `menu.ts`, `featureRegistry.ts`, `src/components/layout/Workspace.tsx`.
