# Problèmes et solutions — lot navigation et composants

Date : 2026-12-11

## Navigation

| # | Problème | Solution |
|---|---|---|
| 1 | L'onglet admin s'appelait « Acceuil » (faute) | Renommé « Accueil » (`TabNavigator.tsx`) |
| 2 | Même onglets et même grille pour la Secrétaire Générale et les rôles en lecture seule | Trois espaces séparés : administration (SG), tableau de bord en lecture seule (Président, Trésorier, Commissaire), espace membre |
| 3 | « Gestion des membres » existait mais aucun bouton n'y menait | Entrée « Membres » ajoutée dans les onglets Gestion / Modules |
| 4 | L'écran « Comptes membres » n'était branché nulle part | Route `MemberAccounts` et entrée dans Gestion / Modules |
| 5 | Le profil membre était inaccessible (bouton jamais branché) | Icône profil ajoutée dans l'en-tête de l'accueil membre |
| 6 | « Modifier mon profil » (admin) n'avait pas de bouton retour | Le bouton retour s'affiche quand l'écran est ouvert depuis la pile |
| 7 | L'écran Épargne n'avait pas de bouton retour | En-tête commun `ScreenHeader` avec retour |
| 8 | L'écran du code PIN était recréé à chaque affichage, avec un en-tête différent selon l'espace | Composant stable `PinSetupRoute`, même en-tête avec retour partout |
| 9 | La route Login était déclarée en trop dans l'espace admin | Retirée : la déconnexion ramène seule à l'écran de connexion |
| 10 | Sessions, bilans et historique admin n'avaient aucune entrée de menu | Écrans Sessions, Bilans et Historique créés et ajoutés aux menus |
| 11 | L'assistant n'avait pas d'entrée dans l'espace membre | Onglet « Assistant » côté membre ; bouton flottant dans les deux espaces |

## Messages d'indisponibilité (interdits)

| # | Problème | Solution |
|---|---|---|
| 12 | Renflouement affichait « Non disponible avec cette base réelle » | Écran refait : structure prévue + badge « En attente de contrat » |
| 13 | « Nouvelle session » et « Statut session » échouaient (pas de route) | Ces boutons ouvrent maintenant l'écran Sessions (badge « En attente de contrat ») |
| 14 | « Exporter bilan » aboutissait à « Export indisponible » | Le bouton ouvre l'écran Bilans |
| 15 | La réouverture d'exercice affichait « Fonctionnalité en construction » | Bouton désactivé, avec le badge « En attente de contrat » |
| 16 | L'écran des prêts et l'accueil membre affichaient « Non disponible… » | Remplacé par « — » ou « Non éligible pour le moment » |
| 17 | Rien n'indiquait si l'assistant marchait ou non | État affiché : en ligne, initialisation, erreur ou clé non configurée (pastille sur le bouton flottant) |

## Composants et erreurs

| # | Problème | Solution |
|---|---|---|
| 18 | Chaque écran avait ses propres boutons, cartes et en-têtes | Jeu commun dans `components/ui/` : Button, TextField, Card, StatusBadge, Loader, ConfirmDialog, AsyncContent |
| 19 | Erreurs affichées de quatre façons différentes (Alert, toast, modale, texte) | Un seul composant, `ServerErrorView`, qui distingue entrée invalide, refus métier, droit insuffisant et panne (`utils/classifyServerError.ts`) |
| 20 | Pas de règles communes de typographie, de tailles tactiles ni d'adaptation à la largeur d'écran | Ajout de `TYPOGRAPHY`, `TOUCH_MIN`, `BREAKPOINTS` et `SHADOWS`, plus le hook `useResponsive` |
| 21 | Épargne : en-tête maison, couleurs écrites en dur, message « Président » affiché pour tous les rôles en lecture seule | Écran pilote migré : composants communs, couleurs du thème, message « Droit insuffisant » qui nomme le bon rôle |
| 22 | Épargne : sans session en cours, le dépôt ne faisait rien, sans aucun message | Le refus est maintenant affiché (« Opération refusée ») ; la règle n'a pas été modifiée |
| 28 | Le composant d'erreur unique demandait trop de code à brancher (état, modale, fabriques) : seul l'écran Épargne l'utilisait | Hook `useServerError()` : quatre appels (`showError`, `showInvalid`, `showBusiness`, `showReadOnly`) et un `errorElement` |
| 29 | Plus de 200 couleurs en dur dans les écrans, sans token équivalent pour une partie d'entre elles | Tokens ajoutés : `COLORS.successBg`, `errorBg`, `warningBg`, `infoBg` et la palette `ACCENTS`. Le registre des fonctions les utilise. Table de correspondance dans le guide. |
| 30 | La migration des écrans de Rosy et de Lorenzo par Ryan aurait créé des conflits (cadrage §10.1) | Migration remise à leurs propriétaires avec `docs/GUIDE_MIGRATION_ECRANS.md` (écran par écran, ligne par ligne) |

## Non résolus (signalés au chef de groupe)

| # | Problème | Statut |
|---|---|---|
| 23 | Aucune route sessions, renflouement ou bilans dans le backend canonique | Écrans prêts ; en attente du contrat API |
| 24 | L'assistant appelle Gemini depuis le téléphone, avec la clé intégrée à l'application | Décision à prendre : faut-il une route d'assistant côté backend ? |
| 25 | Des calculs (soldes, totaux) restent dans les écrans | Signalés, non modifiés (interdiction de toucher aux calculs) |
| 26 | Des fichiers inutilisés restent dans le projet : `SettingsScreen_backup`, `pdfGenerator_backup`, `RefundsManagementScreen`, `ForgotPasswordScreen`, `HomeScreen` | Route `Home` retirée. Liste remise aux propriétaires (Rosy, Lorenzo) : `GUIDE_MIGRATION_ECRANS.md` §6 |
| 27 | Résultats d'appel HTTP non relevés (backend arrêté) | Script prêt dans `PREUVE_LIVRAISON.md` |
