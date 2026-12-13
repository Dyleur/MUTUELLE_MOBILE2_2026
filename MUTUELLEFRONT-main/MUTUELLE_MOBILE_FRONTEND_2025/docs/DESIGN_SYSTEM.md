# Design system — Mutuelle Mobile

Les tokens se trouvent dans `src/constants/config.ts` et les composants dans `src/components/ui/` (tous exportés par `src/components/ui/index.ts`). Les composants graphiques ne contiennent **aucune règle de calcul financier** : ils affichent ce que les hooks et services leur transmettent.

## 1. Tokens

### Couleurs (`COLORS`)
| Rôle | Token | Valeur |
|---|---|---|
| Primaire | `primary` / `primaryDark` / `accent` | #2563EB / #1D4ED8 / #1E40AF |
| Fond / surface | `background` / `surface` | #FFFFFF / #F8FAFC |
| Texte | `text` / `textSecondary` / `textLight` / `textInverse` | #22223B / #64748B / #94A3B8 / #FFFFFF |
| Succès | `success` | #059669 |
| Erreur, refus | `error` | #DC2626 |
| Avertissement, attente | `warning` / `statusOrange` | #D97706 / #F59E0B |
| Information | `info` | #2563EB |
| Bordure | `border` | #E2E8F0 |
| Panne (neutre) | `greyDark` | #64748B |

**Fonds d'état** : `successBg` #ECFDF5 · `errorBg` #FEF2F2 · `warningBg` #FFFBEB · `infoBg` #EFF6FF.

**Palette `ACCENTS`** (identité et dégradés décoratifs, jamais pour un état) : indigo, azure, violet, violetLight, deepIndigo, magenta, rose, pink, pinkDark, purple, purpleDark, teal, mint, orange, cyan, sky, ocean, red. La correspondance entre chaque hexadécimal et son token est dans `GUIDE_MIGRATION_ECRANS.md` §4.

**Couleur d'identité d'un module** : propriété `color` de l'entrée dans `featureRegistry.ts`. Elle est réservée à l'icône, au dégradé d'en-tête (`[color, COLORS.accent]`) et à l'onglet actif. Les états (succès, erreur, attente) utilisent toujours les tokens d'état.

### Typographie (`TYPOGRAPHY`, basée sur `FONT_SIZES` / `FONT_WEIGHTS`)
| Style | Taille / graisse / interligne | Usage |
|---|---|---|
| display | 32 / 800 / 40 | Grands montants |
| title | 20 / 700 / 28 | Titre d'en-tête |
| subtitle | 18 / 600 / 24 | Titre de modale ou de section |
| body | 16 / 400 / 22 | Texte courant, champs |
| bodyStrong | 16 / 600 / 22 | Libellés de bouton, noms |
| caption | 14 / 400 / 20 | Métadonnées, messages |
| label | 12 / 600 / 16 | Libellés de champ (majuscules), badges |

### Espacements (`SPACING`)
xs 4 · sm 8 · md 16 · lg 24 · xl 32 · xxl 48. Marge de page : `md`, `sm` en compact, `xl` sur tablette.

### Rayons (`BORDER_RADIUS`)
sm 8 (icônes) · md 12 (boutons, champs) · lg 16 (cartes) · xl 20 (modales, en-têtes) · full (badges, puces).

### Ombres (`SHADOWS`)
`card` pour les cartes, `raised` pour les modales et le bouton flottant.

### Tailles
- Cible tactile minimale : `TOUCH_MIN = 44`. Bouton : 48 en md, 44 en sm. Bouton retour d'en-tête : 44.
- Icônes : 18 dans une liste, 20 à 24 dans une action, 36 à 64 dans un état vide ou d'erreur.

### Responsive (`BREAKPOINTS`, `useResponsive()`)
| Largeur | Catégorie | Colonnes de grille | Marge |
|---|---|---|---|
| < 360 | compact | 2 | 8 |
| 360–599 | téléphone | 2 | 16 |
| ≥ 600 | tablette | 3 | 32 |
| ≥ 900 | bureau (web) | 4, contenu limité à 1100 de large | 32 |

## 2. Composants

| Composant | Props principales | Rôle |
|---|---|---|
| `Button` | title, onPress, variant (primary, secondary, danger, success, ghost), size (md, sm), icon, loading, disabled, fullWidth | Bouton commun. `LoadingButton` reste exporté pour l'existant. |
| `TextField` | label, error, helper, required, + props de TextInput | Champ de saisie avec libellé, aide et erreur |
| `Card` | children, onPress, accentColor, padded | Surface commune, liseré d'état facultatif |
| `StatusBadge` | status (publiee, en_attente_contrat, lecture_seule, ecriture, succes, refus, en_attente, info), label, size | Badge d'état (contrat, droits, opération) |
| `Loader` | label, fullScreen, color | Chargement |
| `EmptyState` | type, icon, title, message, onRetry | État vide |
| `ServerErrorView` | error, mode (inline, block, modal), title, onRetry, onClose, visible | **Affichage d'erreur unique** (§3) |
| `AsyncContent` | isLoading, error, isEmpty, onRetry, libellés | Enchaînement chargement → erreur → vide → succès |
| `ConfirmDialog` | visible, title, message, destructive, loading, onConfirm, onCancel | Confirmation générique |
| `TransactionConfirmationModal` | (existant) | Confirmation d'une opération financière |
| `OperationResultModal` | (existant) | Résultat d'une opération (succès). L'erreur passe par `ServerErrorView mode="modal"`. |
| `ScreenHeader` | title, subtitle, icon, colors, **variant (tab, stack)**, badge, rightComponent | En-tête commun. `stack` affiche le retour, `tab` ne l'affiche pas. |
| `FeaturePendingView` + `FeatureScreenShell` | featureKey, pendingSections, children | Écran d'une fonction dont la route n'est pas encore au contrat |
| `RoleAccessBanner` | (existant) | Bandeau « Écriture autorisée » / « Lecture seule » |
| `useServerError()` | — (hook) | Branche `ServerErrorView mode="modal"` dans un écran : `showError(err, titre, retry?)`, `showInvalid(msg)`, `showBusiness(msg)`, `showReadOnly(rôle)`, puis `{errorElement}` |

## 3. Erreur serveur unique

La fonction `utils/classifyServerError.ts` classe toute erreur rejetée par l'intercepteur axios (inchangé) :

| Catégorie | Déclencheur | Titre | Icône / couleur | Réessayer |
|---|---|---|---|---|
| `invalid` | 400 de validation (erreurs de champ) ; saisie refusée côté interface | Entrée invalide | crayon / warning | non |
| `business` | `success:false`, 409, 422, 400 avec message métier, 404 | Opération refusée | croix / error | non |
| `forbidden` | 401, 403 ; écriture tentée en lecture seule (`readOnlyError`) | Droit insuffisant | cadenas / statusOrange | non |
| `outage` | Pas de réponse (réseau, délai), 5xx | Service injoignable | nuage barré / greyDark | **oui** |

Le message affiché passe toujours par `sanitizeBackendMessage` : aucun terme technique n'est montré.

## 4. Règles d'usage
- Un écran empilé utilise `ScreenHeader variant="stack"`, un onglet `variant="tab"`. Pas d'en-tête maison.
- Les états de données passent par `AsyncContent`, ou à défaut par `Loader`, `ServerErrorView` et `EmptyState`.
- Toute erreur d'opération s'affiche avec `ServerErrorView`. On n'utilise pas `Alert.alert` pour une erreur serveur.
- Aucun texte d'indisponibilité. Une fonction sans route au contrat affiche `StatusBadge status="en_attente_contrat"` et figure dans `SIGNALEMENT_CHEF_DE_GROUPE.md`.
- Pas de nouvelle couleur hexadécimale dans les écrans : utiliser un token ou la couleur de module du registre.

## 5. Migration progressive

Selon le cadrage DG-02 §10.1, les écrans métier appartiennent à Rosy (L2 à L13) et à Lorenzo (L1, L10, L15, L16). Chacun migre ses écrans en suivant `GUIDE_MIGRATION_ECRANS.md`.

| Lot | Écrans | Responsable | État |
|---|---|---|---|
| Pilote | SavingsScreen | Lorenzo (validation) | ✅ migré par Ryan, à valider |
| Nouveaux écrans | ManagementHub, Sessions, Bilans, Renflouement, HistoriqueAdmin | Ryan | ✅ construits sur le design system |
| 2 | SolidarityScreen, InscriptionsScreen, LoansScreen | Rosy | Guide et outils remis |
| 3 | AssistanceScreen, RepaymentsScreen, MembersManagement, MemberAccounts | Rosy | Guide et outils remis |
| 4 | AdminDashboard, Settings | Rosy | Guide et outils remis |
| 4 | MemberDashboard, MemberHistory, MemberSettings, Pin, Login, Profile | Lorenzo | Guide et outils remis |
