# Signalement au chef de groupe — fonctions non prêtes

Date : 2026-12-11, mis à jour le 2026-12-12 · Émetteur : DEFO TAKOUKAM Ryan, frontend A (navigation et composants)

Ces fonctions ont leur entrée de navigation et leur écran, construits sur le design system. Elles ne peuvent pas encore afficher de données, car **aucune route correspondante n'est inscrite au contrat**, c'est-à-dire dans le backend canonique `mutuelle_web/Backend_Mutuelle`. Dans l'application, elles portent le badge « En attente de contrat ». Aucun texte d'excuse n'est affiché et aucune route hors contrat n'est appelée.

Les routes de l'ancien backend mobile (`MUTUELLE_MOBILE_BACKEND_2025-main`) ne sont **pas** utilisées, conformément à la règle « backend canonique uniquement ».

| # | Fonction | Écran prêt | Clé attendue dans `WEB_ENDPOINTS` | Équivalent dans l'ancien backend (pour info) | Service frontend concerné | Besoin |
|---|---|---|---|---|---|---|
| S1 | Sessions : liste, en cours, création, clôture, statut | `screens/shared/SessionsScreen.tsx` (3 espaces) | `sessions` | `/api/sessions`, `/api/sessions/history` | `services/session.service.ts` (aucun appel aujourd'hui) | Spécification et fusion d'un contrôleur sessions dans le backend canonique |
| S2 | Renflouement : appels, paiements, redevables | `screens/admin/RenflouementScreen.tsx` | `renflouements` | `/api/renfoulements` | `services/renflouement.service.ts` | Idem. Il n'existe pas non plus de table renflouement dans le schéma Flyway. |
| S3 | Bilans de session, d'exercice et par membre, export PDF | `screens/admin/BilansScreen.tsx` | `bilans` | `/api/bilan/*` (11 routes) | `utils/pdfGenerator.ts` | Contrat des bilans. Les **calculs** doivent être faits côté serveur, pas dans l'interface. |
| S4 | Réouverture d'exercice par codes OTP | Bouton « Réouvrir » de `StatusChangeModal` (désactivé, badge) | à définir | — | — | Spécification de la route et du circuit OTP (SG, Président, Trésorier) |
| S5 | Mot de passe oublié | `ForgotPasswordScreen.tsx` (fichier vide, sans entrée) | à définir | — | `services/auth.service.ts` | Décider si c'est dans le périmètre |
| S6 | Notifications push | `NotificationsScreen` (liste vide) | à définir | `/api/notifications/push/token` | `services/pushNotifications.service.ts` | Décider si c'est dans le périmètre ; le flux SSE `/api/events/stream` existe déjà |

## Assistant conversationnel (L14)

- L'entrée est accessible depuis les espaces membre (onglet Assistant et bouton flottant) et administration (bouton flottant, entrée « Assistant » du hub).
- La disponibilité est affichée honnêtement :
  - pastille verte : service configuré ;
  - pastille grise : clé absente ;
  - dans l'écran : « En ligne », « Initialisation… », « Erreur de connexion au service » ou « Clé de service non configurée ».
- **Point à arbitrer** : l'assistant appelle **Gemini directement depuis le client** (`services/chatbot.service.ts`), avec une clé `EXPO_PUBLIC_*` intégrée à l'application. Ce n'est pas une route du contrat, et la clé est exposée dans le bundle. Il faut décider s'il faut une route d'assistant dans le backend canonique (proxy).

## Règles métier encore présentes dans des composants graphiques

Elles n'ont **pas été modifiées**, puisque l'interdiction porte sur les calculs. Elles sont signalées en vue d'un déplacement vers les services ou le backend :

| Fichier | Lignes | Règle |
|---|---|---|
| `screens/admin/SavingsScreen.tsx` | `handleCreateSaving` | Retrait supérieur à l'épargne du membre ; retrait supérieur au trésor ; calcul de « Épargne après » |
| `screens/admin/SavingsScreen.tsx` | `memberSavings`, `totalEpargne`, `totalDepots`, `totalRetraits` | Agrégats calculés dans l'écran |
| `screens/admin/AdminDashboardScreen.tsx` | `stats` (useMemo) | Sommes des comptes membres (trésor, fonds, emprunts…) |
| `screens/admin/SavingsScreen.tsx` | `handleConfirmSaving` | L'opération exige une session en cours. Comme aucune route de session n'existe, **les dépôts et retraits d'épargne sont bloqués** quand aucune session n'est détectée. Ce blocage était silencieux ; il est maintenant affiché comme « Opération refusée ». À arbitrer avec S1. |

## Autres constats
- Le backend canonique n'a pas de `@ControllerAdvice` : les refus métier arrivent en **400** avec `{success:false, message}`, et non en 409/422. `classifyServerError` gère ce cas. Un code d'erreur métier normalisé simplifierait la distinction entre entrée invalide et refus métier.
- Le backend est en `permitAll` (pas de JWT ni de RBAC) : la séparation écriture / lecture seule n'est appliquée **que par l'interface**.
- **Fonction simulée** : `RepaymentsScreen.handlePayPenalty` affiche « Paiement … enregistré avec succès » sans appeler aucune API. Le cadrage l'interdit (§5, règles 5 et 8). Elle relève des lots L7 et L8, à traiter par Rosy pour l'écran et par Nzeufack Ryan pour la route.
- **Confirmations inopérantes sur le web** : déconnexion (SettingsScreen, MemberSettingsScreen) et suppression de session ou d'exercice (AdminDashboardScreen) passent par un `Alert.alert` à plusieurs boutons, qui ne fait rien dans un navigateur. Le remplacement par `ConfirmDialog` est décrit dans `GUIDE_MIGRATION_ECRANS.md`.
