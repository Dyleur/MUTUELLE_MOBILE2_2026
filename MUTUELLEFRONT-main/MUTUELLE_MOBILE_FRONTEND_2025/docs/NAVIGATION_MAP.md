# Carte de navigation — Mutuelle Mobile (frontend A)

Version : 2026-12-11 · Périmètre : L14 (assistant) + Transverse (accueil des écrans à compléter)

Source de vérité des fonctions : `src/navigation/featureRegistry.ts`. Le statut de chaque fonction (publiée ou en attente de contrat) est **déduit** de `WEB_ENDPOINTS` (`src/constants/api.ts`), qui est la liste des routes exposées par le backend canonique `mutuelle_web/Backend_Mutuelle`.

## 1. Arbre des navigateurs

```
AppNavigator
├─ (non connecté)  AuthNavigator        Login · Pin · Home
├─ (PIN requis)    PinScreen (direct)
├─ (responsable)   AdminNavigator (pile)
│   ├─ MainTabs ── TabNavigator
│   │   ├─ Secrétaire Générale — ESPACE D'ADMINISTRATION (écriture)
│   │   │   Accueil · Gestion · RenflouementTab · ParamètresAdmin
│   │   └─ Président / Trésorier / Commissaire — TABLEAU DE BORD (lecture seule)
│   │       Accueil (Tableau de bord) · Modules · BilansTab · ParamètresAdmin
│   ├─ Modules        InscriptionsScreen · SavingsScreen · SolidarityScreen · LoansScreen
│   │                 AssistanceScreen · RepaymentsScreen · MembersManagement · MemberAccounts
│   ├─ Transverses    Sessions · Renflouement · Bilans · HistoriqueAdmin
│   └─ Profil/outils  Profile · EditProfile · Chatbot · Pin
└─ (membre)        MemberNavigator (pile)
    ├─ MainTabs ── TabNavigator — ESPACE MEMBRE
    │   Accueil · Historique · Assistant (→ Chatbot) · Paramètres (Profil)
    └─ Sessions · Profile · Notifications · Chatbot · Pin
```

`ChatbotFAB` (bouton flottant de l'assistant) est présent sur tous les onglets des trois espaces.

## 2. Parcours

### Membre
| Besoin | Chemin |
|---|---|
| Situation personnelle | Onglet **Accueil** |
| Historique | Onglet **Historique**, ou Accueil → « Voir l'historique » |
| Sessions | Accueil → « Sessions » |
| Profil | Onglet **Profil**, ou Accueil → icône profil (en-tête) → Profile → « Modifier » → onglet Profil |
| Notifications | Accueil → icône cloche |
| Assistant | Onglet **Assistant**, ou bouton flottant |
| Code PIN | Profil → « Changer le PIN » (en-tête natif avec retour) |

### Secrétaire Générale (écriture)
| Besoin | Chemin |
|---|---|
| Vue d'ensemble | Onglet **Accueil** |
| Modules de gestion | Onglet **Gestion** (toutes les fonctions), ou Accueil → grille « Gestion Mutuelle » |
| Sessions | Gestion → Sessions ; Accueil → carte Session « Gérer », « Nouvelle Session », « Statut Session » |
| Renflouement | Onglet **Renflouement**, ou Gestion → Renflouement |
| Bilans | Gestion → Bilans ; Accueil → « Bilans financiers » |
| Historique | Gestion → Historique |
| Membres / comptes | Gestion → Membres / Comptes membres |
| Profil, sécurité | Onglet **Paramètres** |
| Assistant | Bouton flottant, ou Gestion → Assistant |

### Président / Trésorier / Commissaire (lecture seule)
| Besoin | Chemin |
|---|---|
| Tableau de bord | Onglet **Tableau de bord** |
| Consulter un module | Onglet **Modules** (badge « Lecture seule »), ou Tableau de bord → « Consultation des modules » |
| Bilans | Onglet **Bilans** |
| Sessions, historique, renflouement | Onglet **Modules** |
| Profil | Onglet **Paramètres** |

Dans les écrans de module, les actions d'écriture sont masquées ou bloquées par `isAdminReadOnly` (règle inchangée, `utils/roles.ts`). Une tentative d'écriture affiche l'erreur « Droit insuffisant » du composant unique.

## 3. Correspondance écran → hook → service → route au contrat

| Écran | Hooks principaux | Service | Routes (`WEB_ENDPOINTS`) |
|---|---|---|---|
| AdminDashboardScreen | useAdminDashboard, useExercices, useMutuelleConfig | dashboard, exercice, config | membres, parametres, exerciceEnCours, aidesParametres, prets, exercices |
| ManagementHubScreen | — (registre) | — | aucune |
| **SavingsScreen (pilote)** | useSavings, useCreateSaving, useAllMembers, useMemberFinance | saving, member | membres, versements (?raison=epargne), sorties, versementEpargne, demandeRetrait, membreById |
| InscriptionsScreen | useAllMembers, useCreateFullMember, useAddInscriptionPayment | member | membres, versementInscription |
| SolidarityScreen | useAllSolidarityPayments, useCreateSolidarityPayment | solidarity | versements, versementSolidarite |
| LoansScreen | useLoans, useCreateLoan, useRepayments | loan | prets, demandePret, remboursements, eligiblePret |
| AssistanceScreen | useAssistances, useAssistanceTypes, useCreateAssistance | assistance | sorties, aidesParametres, demandeAide |
| RepaymentsScreen | useRepayments, useCreateRepayment, useLoans | loan | remboursements, prets |
| MembersManagement | useAllMembers, useCreateFullMember, useUpdateMemberBasicInfo | member | membres, membreById |
| MemberAccounts | useAllMembers, useMembersAccounts | account, member | membres, membreById, parametres |
| AdminHistoryScreen | useTransactions | transaction | membres, versements, sorties |
| SessionsScreen | — | — | **sessions : absente** → en attente de contrat |
| RenflouementScreen | — | — | **renflouements : absente** → en attente de contrat |
| BilansScreen | — | — | **bilans : absente** → en attente de contrat |
| SettingsScreen | useMutuelleConfig, useUpdateMember* | config, member | parametres, membreById, modifierMotDePasse |
| MemberDashboardScreen | useMemberDetailByUser, useMemberFinance, useLoans, usePretEligibility, useTransactions | member, loan, transaction | membres, membreById, prets, eligiblePret, versements, sorties |
| MemberHistoryScreen | useTransactions, useAssistances | transaction, assistance | membres, versements, sorties, aidesParametres |
| MemberSettingsScreen / EditProfile | useUpdateMember* | member | membreById, modifierMotDePasse |
| ChatbotScreen | useChatbot | chatbot (Gemini, client) | aucune : service externe hors contrat |

## 4. Anomalies relevées et traitement

| # | Anomalie | Traitement |
|---|---|---|
| A1 | Onglet admin nommé « Acceuil » et titre membre « Acceuil » | Renommés en « Accueil ». `TabBar` accepte encore l'ancienne graphie. |
| A2 | `MembersManagement` enregistré mais inaccessible | Entrée « Membres » ajoutée dans Gestion / Modules |
| A3 | `MemberAccountsScreen` orphelin | Route `MemberAccounts`, entrée « Comptes membres » |
| A4 | `Profile` inaccessible (`handleProfilePress` jamais branché) | Icône profil ajoutée dans l'en-tête de l'accueil membre |
| A5 | `EditProfile` sans bouton retour (impasse) | `MemberSettingsScreen` affiche le retour quand il est ouvert depuis la pile (`fromStack`) |
| A6 | `SavingsScreen` : en-tête maison sans retour | Remplacé par `ScreenHeader variant="stack"` (pilote) |
| A7 | Route `Pin` déclarée en ligne (remontage à chaque rendu), `headerShown` différent selon la pile | Composant stable `PinSetupRoute`, en-tête natif avec retour dans les deux piles |
| A8 | `Login` déclaré dans la pile admin, `navigate("Login")` à la déconnexion | Retirés : `AppNavigator` bascule seul vers l'authentification |
| A9 | Renflouement : texte « Non disponible avec cette base réelle » | Écran réécrit avec le badge « En attente de contrat » et la structure prévue |
| A10 | Session : création et statut appelaient des services qui échouent | Les entrées mènent à l'écran Sessions |
| A11 | Export bilan : la modale aboutissait à « Export indisponible » | L'entrée mène à l'écran Bilans |
| A12 | Réouverture d'exercice par OTP : alerte « Fonctionnalité en construction » | Bouton désactivé, avec le badge « En attente de contrat » |
| A13 | Textes d'indisponibilité dans LoansScreen et MemberDashboard | Remplacés par une valeur neutre (« — », « Non éligible pour le moment ») |
| A14 | Lecture seule et écriture : même onglet, même grille | Trois espaces distincts dans `TabNavigator` |
| A15 | Doublons et fichiers morts : `SettingsScreen_backup.tsx`, `utils/pdfGenerator_backup.ts`, `RefundsManagementScreen.tsx` (doublon vide de RepaymentsScreen), `ForgotPasswordScreen.tsx` (vide), `HomeScreen.tsx` (placeholder) | Route `Home` retirée de `AuthNavigator` (2026-12-12). Les fichiers relèvent de Rosy et de Lorenzo : suppression remise à leurs propriétaires, voir `GUIDE_MIGRATION_ECRANS.md` §6. |
| A16 | `ExportReportModal` et `StatusChangeModal` (type session) ne sont plus ouverts depuis le tableau de bord | Code conservé, sans entrée active. À retirer ou à rebrancher quand les routes seront publiées. |

## 5. Procédure : publication d'une route au contrat

1. La route est approuvée et fusionnée dans le backend canonique.
2. Ajout de sa clé dans `WEB_ENDPOINTS` (ex. `sessions: "/api/sessions"`).
3. La fonction passe d'elle-même à « publiée » dans le registre : le badge disparaît des menus et des en-têtes.
4. Le corps de l'écran (`FeatureScreenShell` → `children`) est branché sur le service, le jour même.
5. Mise à jour de cette carte et de `PREUVE_LIVRAISON.md`.
