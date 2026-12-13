# Rapport de travaux — Fiche 1 : navigation et composants

| | |
|---|---|
| Responsable | DEFO TAKOUKAM Ryan |
| Frontend | A (`MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025`) |
| Lots | L14 (assistant conversationnel), transverse (accueil des nouveaux écrans) |
| Période | 2026-12-11 → 2026-12-12 |
| Cadre | Fiche 1 et cadrage DG-02 v2.1 (§5 règles d'architecture, §10.1 frontières) |

---

## 1. Résumé

| # | Tâche de la fiche | État | Preuve |
|---|---|---|---|
| 1 | Cartographier les routes et parcours, publier la carte | ✅ Fait | `docs/NAVIGATION_MAP.md` |
| 2 | Écrans dupliqués, liens cassés, retours incohérents | ✅ Fait (16 anomalies) ; suppression des fichiers morts remise à leurs propriétaires | `NAVIGATION_MAP.md` §4, `GUIDE_MIGRATION_ECRANS.md` §6 |
| 3 | Composants communs | ✅ Fait | `src/components/ui/` |
| 4 | Couleurs, typographie, espacements, tailles, responsive | ✅ Fait | `src/constants/config.ts`, `src/hooks/useResponsive.ts`, `docs/DESIGN_SYSTEM.md` |
| 5 | Entrées de navigation des fonctions nouvelles | ✅ Fait (badge « En attente de contrat » tant que la route n'existe pas) | `src/navigation/featureRegistry.ts` |
| 6 | Composant unique d'erreur serveur (4 catégories) | ✅ Composant, classification et hook prêts ; branchement remis aux propriétaires des écrans | `ServerErrorView.tsx`, `classifyServerError.ts`, `useServerError.tsx` |
| 7 | Écran pilote, puis périmètre convenu | ✅ Pilote Épargne fait ; lots 2 à 4 remis à Rosy et à Lorenzo avec un guide ligne par ligne | `DESIGN_SYSTEM.md` §5, `GUIDE_MIGRATION_ECRANS.md` |
| 8 | Test sur navigateur et téléphone | ❌ Non fait : backend arrêté pendant la livraison | `PREUVE_LIVRAISON.md` §2-3 |

L14 (assistant) :
- **accès** : onglet « Assistant » dans l'espace membre, bouton flottant dans les trois espaces, entrée « Assistant » dans le hub de gestion ;
- **disponibilité** : affichée honnêtement par une pastille (en ligne, initialisation, erreur, clé absente).

---

## 2. Ce qui a été fait et comment

### 2.1 Navigation (2026-12-11)

**Trois espaces séparés.** `TabNavigator.tsx` choisit les onglets selon le rôle, avec `canAdminWrite(getAdminRole(...))`. La règle des rôles (`utils/roles.ts`) n'a pas été modifiée.

| Espace | Rôles | Onglets |
|---|---|---|
| Administration (écriture) | Secrétaire Générale | Accueil · Gestion · Renflouement · Paramètres |
| Tableau de bord (lecture seule) | Président, Trésorier, Commissaire | Tableau de bord · Modules · Bilans · Paramètres |
| Membre | Membre | Accueil · Historique · Assistant · Paramètres |

**Registre unique des fonctions.** `navigation/featureRegistry.ts` décrit chaque fonction : libellé, icône, couleur, route d'écran, espaces autorisés et routes API attendues.
- Le statut « publiée » ou « en attente de contrat » est **déduit** de `WEB_ENDPOINTS` (`constants/api.ts`), lu sans modification.
- Quand une route est ajoutée au contrat, le badge disparaît tout seul.

**Hub de gestion.** `ManagementHubScreen` affiche le registre sous forme de grille : il sert d'onglet « Gestion » pour la SG et d'onglet « Modules » pour la lecture seule.

**Nouveaux écrans d'accueil.** `SessionsScreen`, `BilansScreen`, `RenflouementScreen` et `AdminHistoryScreen` sont construits sur `FeatureScreenShell` et `FeaturePendingView`.
- Ils affichent la structure prévue et le badge « En attente de contrat ».
- Ils n'appellent aucune route hors contrat et n'affichent aucun texte d'excuse.

**Corrections de parcours** (anomalies A1 à A14 de `NAVIGATION_MAP.md`) :
- faute « Acceuil » corrigée ;
- écrans orphelins rebranchés : Membres, Comptes membres, Profil ;
- bouton retour ajouté où il manquait : EditProfile, Épargne ;
- route PIN stabilisée par le composant `PinSetupRoute` ;
- route `Login` en trop retirée de la pile admin ;
- textes « non disponible » remplacés par le badge de statut, ou par une valeur neutre.

### 2.2 Design system (2026-12-11)

- **Tokens** (`constants/config.ts`) : `TYPOGRAPHY`, `SPACING`, `BORDER_RADIUS`, `SHADOWS`, `TOUCH_MIN = 44` et `BREAKPOINTS`.
- **Responsive** : hook `useResponsive()` (compact, téléphone, tablette, bureau ; colonnes de grille et marges).
- **Composants** (`components/ui/`) : `Button`, `TextField`, `Card`, `StatusBadge`, `Loader`, `ConfirmDialog`, `AsyncContent`, `ServerErrorView` et `FeaturePendingView`. `ScreenHeader` reçoit une variante `stack` (avec retour) ou `tab` (sans retour), et `TabBar` est harmonisé.
- **Documentation** : `docs/DESIGN_SYSTEM.md`.

### 2.3 Erreur serveur unique (2026-12-11, complétée le 2026-12-12)

- **Classification** (`utils/classifyServerError.ts`). Elle lit l'objet rejeté par l'intercepteur axios, qui n'a pas été modifié, et le range dans l'une des quatre catégories :
  - **entrée invalide** : 400 de validation, erreurs de champ ;
  - **refus métier** : `success:false`, 409, 422, 404 ;
  - **droit insuffisant** : 401, 403, rôle en lecture seule ;
  - **panne** : réseau, délai dépassé, 5xx. C'est la seule catégorie qui propose « Réessayer ».

  Le message passe par `sanitizeBackendMessage`, si bien qu'aucun terme technique n'est montré.
- **Affichage** (`components/ui/ServerErrorView.tsx`) : trois modes, `inline`, `block` et `modal`.
- **Branchement simplifié** (`components/ui/useServerError.tsx`, 2026-12-12). Le hook rassemble le schéma de l'écran pilote en quatre appels : `showError(err, titre, retry?)`, `showInvalid(msg)`, `showBusiness(msg)`, `showReadOnly(rôle)`. Il suffit ensuite de rendre `{errorElement}`. Il ne contient aucune règle métier.

### 2.4 Écran pilote Épargne (2026-12-11)

`SavingsScreen` a été migré :
- `ScreenHeader variant="stack"` ;
- `AsyncContent` et `EmptyState` ;
- couleurs du thème ;
- `ServerErrorView mode="modal"` ;
- message « Droit insuffisant » qui nomme le bon rôle.

Le dépôt bloqué sans session en cours était silencieux ; il affiche maintenant « Opération refusée ». **La règle elle-même n'a pas changé.**

### 2.5 Tokens de couleur complémentaires (2026-12-12)

Plus de 200 couleurs hexadécimales restaient en dur dans les écrans.
- **Ajouts** dans `constants/config.ts` : `COLORS.successBg`, `errorBg`, `warningBg` et `infoBg`, ainsi que la palette `ACCENTS` (18 couleurs d'identité et de dégradé). Ce sont des ajouts uniquement : aucune valeur existante n'a changé.
- `featureRegistry.ts` utilise désormais ces tokens au lieu de valeurs en dur.
- **Correspondance** : la table complète hexadécimal → token figure dans `GUIDE_MIGRATION_ECRANS.md` §4.

### 2.6 Respect des frontières du cadrage (2026-12-12)

Selon le cadrage DG-02 §10.1, les écrans métier appartiennent à d'autres membres du projet A :
- **Rosy** : L2 à L13 (écrans administratifs) ;
- **Lorenzo** : L1, L10, L15, L16 (connexion, épargne, espace membre, PIN, historique).

Pour éviter les conflits, Ryan n'a **pas** migré leurs écrans et n'a **pas** supprimé leurs fichiers. Il leur remet `docs/GUIDE_MIGRATION_ECRANS.md`, qui contient :
- chaque `Alert.alert` et chaque modale d'erreur, avec sa ligne et l'appel `useServerError` qui le remplace ;
- les confirmations à passer en `ConfirmDialog` ;
- la table des couleurs ;
- la liste des fichiers morts, avec leur propriétaire.

La route `Home` a été retirée de `AuthNavigator` (fichier de navigation de Ryan), car aucun écran n'y menait. Le fichier `HomeScreen.tsx` lui-même est laissé à Lorenzo.

### 2.7 Interdictions respectées

| Interdiction | Contrôle |
|---|---|
| Services API, objets de transfert, routes HTTP | `src/services/`, `src/types/`, `src/api/`, `src/adapters/` et `src/constants/api.ts` ne sont pas modifiés : dernière modification le 2026-12-09, date de la copie du projet. |
| Calculs | Aucun `useMemo` de calcul modifié. Les calculs restés dans les écrans sont signalés dans `SIGNALEMENT_CHEF_DE_GROUPE.md`. |
| Règles d'autorisation | `utils/roles.ts` n'est pas modifié. |
| Backend | Aucun fichier de `mutuelle_web/` ni de `MUTUELLE_MOBILE_BACKEND_2025-main/` n'est modifié. |

---

## 3. Fichiers créés et modifiés

Chemins relatifs à `MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025/`. La colonne « Création / modification » est établie par comparaison avec `_BACKUP_AVANT_MIGRATION_20261125_215647/frontend`.

### 3.1 Code créé
| Fichier | Rôle |
|---|---|
| `src/navigation/featureRegistry.ts` | Registre unique des fonctions et statut de contrat |
| `src/navigation/PinSetupRoute.tsx` | Route PIN stable, avec retour |
| `src/components/FeatureScreenShell.tsx` | Gabarit d'écran pour une fonction en attente de contrat |
| `src/components/ui/Button.tsx` | Bouton commun |
| `src/components/ui/TextField.tsx` | Champ de saisie commun |
| `src/components/ui/Card.tsx` | Carte commune |
| `src/components/ui/StatusBadge.tsx` | Badge d'état (contrat, droits, opération) |
| `src/components/ui/Loader.tsx` | Chargeur |
| `src/components/ui/ConfirmDialog.tsx` | Confirmation générique |
| `src/components/ui/AsyncContent.tsx` | Chargement, erreur, vide, succès |
| `src/components/ui/ServerErrorView.tsx` | Affichage d'erreur unique |
| `src/components/ui/FeaturePendingView.tsx` | Vue « En attente de contrat » |
| `src/components/ui/useServerError.tsx` | Hook de branchement de l'erreur unique (2026-12-12) |
| `src/hooks/useResponsive.ts` | Catégories de largeur, colonnes, marges |
| `src/utils/classifyServerError.ts` | Classification des erreurs en 4 catégories |
| `src/utils/assistantStatus.ts` | État de disponibilité de l'assistant |
| `src/screens/admin/ManagementHubScreen.tsx` | Hub Gestion / Modules |
| `src/screens/admin/BilansScreen.tsx` | Accueil de la fonction Bilans |
| `src/screens/admin/AdminHistoryScreen.tsx` | Historique côté administration |
| `src/screens/shared/SessionsScreen.tsx` | Accueil de la fonction Sessions (3 espaces) |

### 3.2 Code modifié
| Fichier | Modification |
|---|---|
| `src/navigation/TabNavigator.tsx` | Trois espaces distincts ; onglet Assistant côté membre |
| `src/navigation/AdminNavigator.tsx` | Routes Sessions, Renflouement, Bilans, HistoriqueAdmin, MemberAccounts, EditProfile ; `Login` retiré |
| `src/navigation/MemberNavigator.tsx` | Routes Sessions, Profile, Notifications, Chatbot, Pin |
| `src/navigation/AuthNavigator.tsx` | Route orpheline `Home` retirée (2026-12-12) |
| `src/constants/config.ts` | Tokens typographie, ombres, tailles, points de rupture ; fonds d'état et `ACCENTS` (2026-12-12) |
| `src/components/ui/index.ts` | Export des nouveaux composants et de `useServerError` |
| `src/components/ui/ScreenHeader.tsx` | Variantes `stack` / `tab`, badge |
| `src/components/ui/TabBar.tsx` | Libellés corrigés, harmonisation |
| `src/components/ChatbotFAB.tsx` | Pastille de disponibilité, présence dans les trois espaces |
| `src/components/StatusChangeModal.tsx` | Réouverture par OTP désactivée, avec badge « En attente de contrat » |
| `src/screens/shared/ChatbotScreen.tsx` | État affiché : en ligne, initialisation, erreur, clé absente |
| `src/screens/admin/RenflouementScreen.tsx` | Réécrit sur le gabarit, sans texte d'indisponibilité |
| `src/screens/admin/SavingsScreen.tsx` | Écran pilote migré (à faire valider par Lorenzo, L10) |
| `src/screens/admin/AdminDashboardScreen.tsx` | Entrées Session et Bilan redirigées vers leurs écrans ; textes d'indisponibilité retirés |
| `src/screens/admin/LoansScreen.tsx` | Texte d'indisponibilité remplacé par une valeur neutre |
| `src/screens/admin/SettingsScreen.tsx` | Accès au profil et au PIN harmonisé |
| `src/screens/member/MemberDashboardScreen.tsx` | Icône profil dans l'en-tête ; texte d'indisponibilité remplacé |
| `src/screens/member/MemberSettingsScreen.tsx` | Bouton retour quand l'écran est ouvert depuis la pile (`fromStack`) |

### 3.3 Documentation
| Fichier | État |
|---|---|
| `docs/NAVIGATION_MAP.md` | Créé ; mis à jour le 2026-12-12 (frontend A, A15) |
| `docs/DESIGN_SYSTEM.md` | Créé ; mis à jour le 2026-12-12 (`useServerError`, tokens, responsables par lot) |
| `docs/PREUVE_LIVRAISON.md` | Créé |
| `docs/PROBLEMES_ET_SOLUTIONS.md` | Créé ; mis à jour le 2026-12-12 (points 26, 28 à 30) |
| `docs/SIGNALEMENT_CHEF_DE_GROUPE.md` | Créé ; mis à jour le 2026-12-12 (émetteur, paiement simulé, confirmations web) |
| `docs/GUIDE_MIGRATION_ECRANS.md` | Créé le 2026-12-12 : guide de remise à Rosy et Lorenzo |
| `docs/RAPPORT_TRAVAUX_RYAN.md` | Ce document |

---

## 4. Vérifications effectuées

| Contrôle | Commande | Résultat |
|---|---|---|
| Typage strict | `npx tsc --noEmit -p .` | 0 erreur (2026-12-11 et 2026-12-12) |
| Construction du bundle web | `npx expo export --platform web` | OK (2026-12-11 et 2026-12-12) |
| Classification des erreurs | Script de 14 cas sur `classifyServerError` | 14/14 (2026-12-11) |
| Périmètre du 2026-12-12 | `find src docs -newer <repère>` | Uniquement les fichiers de Ryan listés ci-dessus |
| Fichiers protégés | Date de modification de `services/`, `types/`, `api/`, `constants/api.ts` | Inchangés depuis le 2026-12-09 |

---

## 5. Reste à faire

| # | Action | Responsable |
|---|---|---|
| 1 | Recette sur navigateur et sur téléphone, backend lancé (script dans `PREUVE_LIVRAISON.md`) | Ryan, avec Grace (tests) |
| 2 | Migrer les écrans des lots 2 à 4 selon `GUIDE_MIGRATION_ECRANS.md` | Rosy (admin), Lorenzo (membre) |
| 3 | Valider l'écran pilote Épargne | Lorenzo |
| 4 | Supprimer les fichiers morts (`GUIDE_MIGRATION_ECRANS.md` §6) | Rosy, Lorenzo |
| 5 | Tracer la concertation sur les entrées de navigation des nouvelles fonctions | Ryan, Rosy, Lorenzo |
| 6 | Contrats sessions, renflouement, bilans ; relais serveur de l'assistant (clé Gemini côté client) | Chef de groupe |
| 7 | Paiement de pénalité simulé (`RepaymentsScreen.handlePayPenalty`) | Rosy, Nzeufack Ryan |
| 8 | Commiter le travail sur une branche `feat/frontend-a-navigation-composants` : le dossier est aujourd'hui hors de git | Ryan |
