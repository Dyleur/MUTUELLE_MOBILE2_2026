# Guide de migration des écrans vers les composants communs

Date : 2026-12-12 · Émetteur : DEFO TAKOUKAM Ryan (frontend A : navigation, composants communs, L14)
Destinataires : **DONANG DONGMO Rosy** (écrans administratifs L2 à L13), **ESSIANE ESSA'A Lorenzo** (L1, L10, L15, L16)

## Pourquoi ce guide

Selon le cadrage DG-02 (§6 et §10.1), les écrans métier appartiennent à Rosy et à Lorenzo. Ryan ne les modifie donc pas lui-même, pour ne pas entrer en conflit avec leurs branches. Ce guide leur remet :
- les outils prêts à brancher ;
- la liste exacte des changements, écran par écran.

Chaque propriétaire migre ses écrans dans sa propre branche (`feat/frontend-a-*`). Ryan relit si on le lui demande.

**Règle absolue** : le changement porte uniquement sur l'affichage. Les conditions des gardes, les `useMemo` de calcul, les hooks, les services, les types et `utils/roles.ts` restent identiques.

## 1. Outils disponibles (`src/components/ui`)

| Besoin | Outil |
|---|---|
| Afficher une erreur | `useServerError()` (nouveau) → `showError`, `showInvalid`, `showBusiness`, `showReadOnly`, `errorElement` |
| Confirmer une action | `ConfirmDialog` (`destructive` pour une suppression ou une déconnexion) |
| Annoncer un succès | `OperationResultModal type="success"` |
| En-tête | `ScreenHeader` (`variant="stack"` dans une pile, `"tab"` dans un onglet) |
| Chargement, erreur, vide, succès d'une liste | `AsyncContent` (sinon `Loader`, `ServerErrorView mode="block"` et `EmptyState`) |
| Bouton, champ, carte, badge | `Button`, `TextField`, `Card`, `StatusBadge` |
| Couleurs | `COLORS` et `ACCENTS` (`constants/config.ts`), ou couleur du module (`getFeature(key).color`) |

### Utilisation de `useServerError`
```tsx
import { useServerError } from "../../components/ui";
import { getRoleLabel } from "../../utils/roles";

const { showError, showInvalid, showBusiness, showReadOnly, errorElement } = useServerError();

if (isReadOnly) return showReadOnly(getRoleLabel(adminRole));         // Droit insuffisant
if (!montant || montant <= 0) return showInvalid("Saisissez un montant valide.");   // Entrée invalide
if (!currentSession?.id) return showBusiness("Aucune session en cours.");  // Refus métier
try { await mutation.mutateAsync(...); }
catch (e) { showError(e, "Paiement impossible", handleConfirm); }      // Classée automatiquement

return (<View>…{errorElement}</View>);                                   // une seule fois
```

Règles d'usage :
- `showError` accepte l'erreur brute : pas besoin de lire `error.userFriendlyMessage` ou `err.response.data.message`. La classification et le masquage des termes techniques sont automatiques.
- « Réessayer » n'apparaît que pour une panne.
- `setResultModal({ type: 'error', … })` est remplacé partout par `showError(…)`. `OperationResultModal` ne sert plus qu'aux **succès**.

**Pourquoi abandonner `Alert.alert`** :
- il ne distingue pas les quatre catégories d'erreur ;
- sur le **web** (react-native-web), un `Alert.alert` avec plusieurs boutons ne fait rien. Les confirmations de déconnexion et de suppression sont donc **inopérantes dans le navigateur** aujourd'hui.

## 2. Écrans de Rosy (L2 à L13)

Les lignes indiquées sont celles du 2026-12-12.

### SolidarityScreen (L4) — lot 2
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 186 | `Alert` « Mode Consultation » | `showReadOnly(getRoleLabel(adminRole))` |
| 190 | `Alert` « Membre Exempté » | `showBusiness("Ce membre s'est inscrit après le début de la session : il est exempté de solidarité pour cette session.", "Membre exempté")` |
| 202 | Aucun membre sélectionné | `showInvalid("Aucun membre sélectionné.")` |
| 204 | Montant invalide | `showInvalid("Saisissez un montant valide.")` |
| 205 | Aucune session courante | `showBusiness("Aucune session en cours.")` |
| 208 | Montant trop élevé | `showBusiness(\`Maximum autorisé : ${formatCurrency(montantAttendu)}\`, "Montant trop élevé")` |
| 256 | `setResultModal` erreur | `showError(error, "Paiement impossible")` |

Autres changements : 9 couleurs hexadécimales ; 2 `ActivityIndicator` à remplacer par `Loader` ou `AsyncContent`.

### InscriptionsScreen (L3) — lot 2
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 825 | Permission d'accès aux photos | **à garder** (demande du système, pas une erreur serveur) |
| 860, 864, 872, 876 | Champs obligatoires, mot de passe, adresse électronique, téléphone | `showInvalid(…)` (même message) |
| 1331 | `setResultModal` erreur | `showError(error, "Inscription impossible")` |
| 1347 | Montant invalide | `showInvalid("Montant invalide.")` |
| 1423 | `setResultModal` erreur | `showError(error, "Paiement impossible")` |

Autres changements : 11 couleurs hexadécimales ; 5 `ActivityIndicator` ; listes sans `EmptyState`. Les champs de formulaire peuvent passer à `TextField`.

### LoansScreen (L7) — lot 2
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 326, 366 | Aucun membre ou emprunt sélectionné | `showInvalid(…)` |
| 327 | « Chargement, veuillez patienter » | désactiver le bouton (`Button loading`), sans alerte |
| 329, 368 | Montant invalide | `showInvalid(…)` |
| 337, 339, 342 | Épargne insuffisante, plafond, liquidités | `showBusiness(message, titre)` (même texte) |
| 344 | Aucune session | `showBusiness("Aucune session en cours.")` |
| 416, 444 | `setResultModal` erreur | `showError(error, "Création impossible")` / `showError(error, "Remboursement impossible")` |

Autres changements : 6 couleurs hexadécimales ; 3 `ActivityIndicator`.

### AssistanceScreen (L9) — lot 3
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 364, 368, 372, 463, 467 | Saisie manquante ou invalide | `showInvalid(…)` |
| 376, 381 | Fonds insuffisant, session introuvable | `showBusiness(…)` |
| 431 à 437 | `onError` → `setResultModal` erreur | `showError(err, "Assistance impossible")` |
| 485 | `Alert` « Succès » | `OperationResultModal type="success"` |
| 488 | `Alert` avec `err.response.data` | `showError(err, "Création du type impossible")` |

Autres changements : 18 couleurs hexadécimales (violets → `ACCENTS.violet` / `ACCENTS.violetLight`) ; 5 `ActivityIndicator`.

### RepaymentsScreen (L8) — lot 3
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 405 | Champs incorrects | `showInvalid(…)` |
| 413 | Montant trop élevé | `showBusiness(…, "Montant trop élevé")` |
| 1037 | `setResultModal` erreur | `showError(error, "Remboursement impossible")` |
| 1046 | ⚠️ « Simulation de paiement » | **à traiter en priorité** (voir §5) |

Autres changements : 11 couleurs hexadécimales ; 4 `ActivityIndicator`.

### MembersManagementScreen (L2) — lot 3
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 79 | Permission d'accès aux photos | à garder |
| 103 | Sélecteur d'images | `showError(e, "Sélection d'image impossible")` |
| 112 | Champs obligatoires | `showInvalid(…)` |
| 163, 338 | Création, mise à jour | `showError(error, "Création impossible")` / `showError(error, "Mise à jour impossible")` |

Autres changements : 2 couleurs hexadécimales (`#ECFDF5` → `COLORS.successBg`, `#F3F4F6` → `COLORS.greyLight`) ; 4 `ActivityIndicator`.

### MemberAccountsScreen (L2) — lot 3
Aucune alerte à remplacer. Changements : 3 couleurs hexadécimales ; 2 `ActivityIndicator` → `AsyncContent` avec `isEmpty`.

### SettingsScreen (L13) — lot 4
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 156 | Confirmation de déconnexion (`Alert` à boutons, **ne marche pas sur le web**) | `ConfirmDialog destructive` |
| 616, 626, 641 | Saisie requise | `showInvalid(…)` |
| 653 | `Alert` « Succès » | `OperationResultModal type="success"` |
| 663 | `Alert` avec `e.response.data` | `showError(e, "Mise à jour impossible")` |

Autres changements : 3 couleurs hexadécimales ; en-tête maison → `ScreenHeader variant="tab"`.

### AdminDashboardScreen — lot 4
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 204 | Confirmation de suppression (`Alert` à boutons, ne marche pas sur le web) | `ConfirmDialog destructive` ; erreur du `catch` → `showError` |

Autres changements :
- 33 couleurs hexadécimales : les couleurs des tuiles de module doivent venir de `getFeature(key).color`. Aujourd'hui, le tableau de bord donne aux Emprunts l'orange `#F77F00` alors que le registre utilise le violet : à aligner.
- 4 `ActivityIndicator`.
- En-tête maison → `ScreenHeader variant="tab"`.
- `stats` (`useMemo`) : **ne pas toucher**, c'est un calcul déjà signalé au chef de groupe.

## 3. Écrans de Lorenzo (L1, L10, L15, L16)

### SavingsScreen (L10) — **écran pilote déjà migré par Ryan**
L'écran a été migré lors de la livraison du 2026-12-11. **Lorenzo doit le relire et le valider**, puisque c'est son lot.

Il reste 3 alertes :
- l.208 → `showInvalid("Aucun membre sélectionné.")` ;
- l.211 et l.213 → `showBusiness(…)` (épargne insuffisante, trésor insuffisant).

L'écran utilise `opError` en local ; il peut passer à `useServerError` sans changement de comportement.

### MemberSettingsScreen (L15)
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 60 | Confirmation de déconnexion (ne marche pas sur le web) | `ConfirmDialog destructive` |
| 72 | Échec de la déconnexion | `showError(e, "Déconnexion impossible")` |
| 296, 306, 314 | Saisie requise | `showInvalid(…)` |
| 323 | `Alert` « Succès » | `OperationResultModal type="success"` |
| 330 | `Alert` avec `e.response.data` | `showError(e, "Mise à jour impossible")` |

### PinScreen (L15)
| Ligne | Aujourd'hui | Remplacer par |
|---|---|---|
| 218 | `Alert` « Accès refusé » (lecture seule) | `showReadOnly(getRoleLabel(adminRole))` |

Autres changements : 3 `ActivityIndicator` → `Loader`.

### MemberDashboardScreen (L10 et L16) — lot 4
- l.472 : `Alert` « Emprunt » à titre d'information. Il peut rester, ou devenir une `Card` ou un bandeau. Ce n'est pas une erreur.
- **80 couleurs hexadécimales** : voir la table du §4. Les gris Tailwind deviennent des tokens `COLORS` ; rose et violet → `ACCENTS.pink` / `ACCENTS.purple`.
- 1 `ActivityIndicator`.

### MemberHistoryScreen (L16) — lot 4
- 39 couleurs hexadécimales, dont les dégradés par type d'opération (l.186-194) → `ACCENTS`.
- Les états vide et chargement doivent passer par `AsyncContent`.

### LoginScreen, ProfileScreen, NotificationsScreen
Ni alerte ni couleur en dur. Seulement 2 `ActivityIndicator` à remplacer, dans Login et dans Profile → `Loader`.

## 4. Table hexadécimal → token

| Hexadécimal | Token | Hexadécimal | Token |
|---|---|---|---|
| #2563EB, #3B82F6 | `COLORS.primary` | #1D4ED8 | `COLORS.primaryDark` |
| #1E40AF, #1E3A8A, #312E81 | `COLORS.accent` | #FFFFFF, `"white"` | `COLORS.background` / `COLORS.textInverse` |
| #059669, #16A34A, #15803D | `COLORS.success` | #10B981, #22C55E | `COLORS.statusGreen` |
| #DC2626, #D90429 | `COLORS.error` | #EF4444 | `COLORS.statusRed` |
| #D97706, #B45309, #92400E | `COLORS.warning` | #F59E0B, #FCD34D, #FBD38D | `COLORS.statusOrange` |
| #ECFDF5, #F0FDF4, #DCFCE7, #BBF7D0 | `COLORS.successBg` | #FEF2F2, #FFF5F5, #FFEBEE, #FEE2E2, #FAC7C7 | `COLORS.errorBg` |
| #FFFBEB, #FDE68A | `COLORS.warningBg` | #EFF6FF, #F0F9FF, #DBEAFE, #BFDBFE | `COLORS.infoBg` |
| #F9FAFB, #FAFAFA, #FAFBFC, #FAFFFE, #F7F7F7 | `COLORS.surface` | #F3F4F6, #F5F5F5, #F3F3F3 | `COLORS.greyLight` |
| #E5E7EB, #E5E5E5 | `COLORS.border` | #9CA3AF, #A3A3A3 | `COLORS.textLight` |
| #6B7280, #4B5563, #525252, #64748B | `COLORS.textSecondary` | #1F2937, #111827, #262626, #171717, #064E3B | `COLORS.textDark` |
| #4361EE | `ACCENTS.indigo` | #3A86FF | `ACCENTS.azure` |
| #7209B7 | `ACCENTS.violet` | #9D4EDD, #A663CC | `ACCENTS.violetLight` |
| #5B21B6, #7C3AED | `ACCENTS.purpleDark` | #8B5CF6, #F5F3FF (en fond : `${ACCENTS.purple}14`) | `ACCENTS.purple` |
| #EC4899, #FCE7F3 (en fond) | `ACCENTS.pink` | #DB2777 | `ACCENTS.pinkDark` |
| #B5179E | `ACCENTS.magenta` | #F72585 | `ACCENTS.rose` |
| #38A3A5 | `ACCENTS.teal` | #57CC99, #06FFA5, #0EAD69 | `ACCENTS.mint` |
| #F77F00, #FCBF49 | `ACCENTS.orange` | #E63946 | `ACCENTS.red` |
| #0EA5E9, #0284C7 | `ACCENTS.sky` | #0891B2 | `ACCENTS.ocean` |

Un fond pâle s'obtient à partir du token, avec une transparence : `` `${ACCENTS.pink}14` ``. Si une valeur manque dans la table, demandez à Ryan d'ajouter un token plutôt que d'écrire un hexadécimal.

## 5. Points signalés (sans correction par Ryan)

1. **RepaymentsScreen l.1046, « Simulation de paiement »** : `handlePayPenalty` affiche « enregistré avec succès » **sans aucun appel API**. Le cadrage interdit les fonctions simulées et les succès inventés (§5, règles 5 et 8). À brancher sur la route des pénalités (L7 et L8, contrat de Nzeufack Ryan), ou à désactiver avec `StatusBadge status="en_attente_contrat"`.
2. **AdminDashboardScreen l.204** : la suppression de session appelle `deleteSessionMutation`, alors qu'aucune route `sessions` n'est au contrat (voir S1 dans `SIGNALEMENT_CHEF_DE_GROUPE.md`).

## 6. Fichiers inutilisés à supprimer par leur propriétaire

Aucun de ces fichiers n'est importé (vérifié par `grep` le 2026-12-12). Ryan ne les supprime pas lui-même, parce qu'ils sont dans le périmètre d'autres personnes.

| Fichier | Propriétaire | Constat |
|---|---|---|
| `src/screens/admin/SettingsScreen_backup.tsx` | Rosy (L13) | Copie de sauvegarde, 27 `Alert.alert` |
| `src/utils/pdfGenerator_backup.ts` | Rosy (L12) | Copie de sauvegarde |
| `src/screens/admin/RefundsManagementScreen.tsx` | Rosy (L8) | Doublon vide de RepaymentsScreen (41 lignes) |
| `src/screens/admin/.RepaymentsScreen.tsx.swp` | Rosy (L8) | Fichier d'échange de l'éditeur vim |
| `src/screens/auth/ForgotPasswordScreen.tsx` | Lorenzo (L1) | Fichier vide (S5 du signalement) |
| `src/screens/shared/HomeScreen.tsx` | Lorenzo (L1) | Écran provisoire. Ryan a retiré sa route `Home` de `AuthNavigator` (le 2026-12-12), car aucun écran n'y menait. |

## 7. Suivi

| Lot | Écrans | Responsable | État |
|---|---|---|---|
| Pilote | SavingsScreen | Lorenzo (validation) | Migré par Ryan, **à valider** |
| 2 | Solidarity, Inscriptions, Loans | Rosy | Guide et outils remis |
| 3 | Assistance, Repayments, MembersManagement, MemberAccounts | Rosy | Guide et outils remis |
| 4 | AdminDashboard, Settings | Rosy | Guide et outils remis |
| 4 | MemberDashboard, MemberHistory, MemberSettings, Pin, Login, Profile | Lorenzo | Guide et outils remis |

Fin de migration d'un écran : plus aucun `Alert.alert` (hors permissions), aucun `type: 'error'`, aucun hexadécimal, et `npx tsc --noEmit` sans erreur.
