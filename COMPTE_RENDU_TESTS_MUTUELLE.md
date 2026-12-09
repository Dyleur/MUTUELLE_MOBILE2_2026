# Compte rendu — Migration de « Mutuelle Mobile 2 » vers la base réelle `mutuelle_web`

Date : 26 novembre 2026  
Périmètre : frontend mobile Expo (`MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025`) et backend web existant (`mutuelle_web/Backend_Mutuelle`).

## 1. Objectif et décisions

L’application mobile devait cesser d’utiliser la base/API fictive héritée (ancien backend mobile, API Render distante) pour consommer **exclusivement** la base réelle `mutuelle_web` (migrations Flyway V1→V20).

Décisions appliquées :

- **Un seul backend** : `mutuelle_web/Backend_Mutuelle` sur `http://10.97.145.254:8080` ; surcharge possible via `EXPO_PUBLIC_API_BASE_URL`.
- **Authentification réelle** : `POST /api/auth/login-membre` et `POST /api/auth/login-administration`, corps `{login,password}`, réponse `{success,message,data}`. Aucun JWT, aucun refresh, aucun token stocké.
- **Rôles** : `PRESIDENT`, `TRESORIER`, `SECRETAIRE_GENERAL`, `COMMISSAIRE_AUX_COMPTES` → `is_administrateur=true` ; les autres comptes restent `MEMBRE`. Le backend web étant en `anyRequest().permitAll()`, ces rôles sont indicatifs côté interface.
- **Aucune donnée inventée** : les montants payés sont calculés depuis les dettes réelles (`dette_inscription`, `dette_solidarite`) et les paramètres généraux (`/api/parametres`) ; les libellés d’exercice sont dérivés de `dateOuverture` ; le plafond d’emprunt vient de `/api/membres/{id}/eligible-pret`.
- **Fonctions absentes du schéma** : signalées explicitement « Non disponible avec cette base réelle » au lieu d’appeler des endpoints inexistants.
- Aucun commit ni push ; le dépôt racine n’est pas un dépôt git.

## 2. Sauvegarde et environnement

| Élément | Détail |
|---|---|
| Originaux avant intervention | `_BACKUP_AVANT_MIGRATION_20261125_215647` |
| Base isolée | `mutuelle_db_reelle` sur MySQL local `3306`, utilisateur `mutuelle_app` |
| Dump après Flyway V1→V20 | `/tmp/opencode/db-backups/mutuelle_db_reelle_apres_flyway_20261125.sql` (45 Ko) |
| Secret MySQL | transmis uniquement via `MYSQL_PWD`, jamais écrit dans un fichier projet |
| Node utilisé | Node 22 local (`/home/x/.local/node-v22.23.5-linux-x64/bin`) |
| Ports actifs | `3306` MySQL, `8080` backend, `19000` Metro natif, `19006` Expo web, `9222` Chromium CDP |

Le script destructif `reset_operational_data.sql` n’a **pas** été exécuté. Docker a été écarté au profit de MySQL local.

## 3. Modifications appliquées (principaux fichiers)

### Adaptations backend ↔ frontend
- `src/constants/api.ts`, `src/constants/config.ts`, `src/constants/strings.ts`
- `src/adapters/webBackendAuth.ts`, `src/adapters/webBackendData.ts`
- `src/api/axiosInstance.ts`, `src/services/auth.service.ts`
- `src/context/AuthContext.tsx`, `src/context/AppContext.tsx`, `src/navigation/AppNavigator.tsx`
- `src/screens/auth/LoginScreen.tsx`, `src/types/*`

### Services réécrits ou neutralisés
`member.service.ts`, `account.service.ts`, `dashboard.service.ts`, `loan.service.ts`, `exercice.service.ts`, `config.service.ts`, `transaction.service.ts`, `assistance.service.ts`, `context.service.ts`, `user.service.ts`, `saving.service.ts`, `solidarity.service.ts`, `session.service.ts`, `renflouement.service.ts`, `pushNotifications.service.ts`, `utils/pdfGenerator.ts`.

### Corrections métier finales
- `webBackendData.ts` : `calculatePaidAmounts()` et `mapWebMembre(m, fees)` calculent les sommes payées à partir des dettes et des paramètres ; `mapWebExercice()` dérive `Exercice 2026` de `dateOuverture`.
- `member.service.ts`, `account.service.ts`, `dashboard.service.ts` : chargent `/api/parametres` avant le mapping.
- `hooks/useLoan.ts` + `MemberDashboardScreen.tsx` : nouveau hook `usePretEligibility` ; le « Potentiel d’Emprunt » affiche le message et le plafond renvoyés par le backend, plus aucune formule locale.
- `dashboard.service.ts` + `AdminDashboardScreen.tsx` : 37 prêts `non rembourse` → `44 520 000 FCFA` ; inscriptions → `3 000 000 FCFA`.
- `screens/admin/LoansScreen.tsx` : comparaisons d’identifiants en `String()` (UUID) au lieu de `Number()` ; 13 prêts actifs affichés ; sous-titre « Non disponible avec cette base réelle » quand aucune session n’existe.
- `screens/member/MemberDashboardScreen.tsx` : statut « En règle » et barres de progression basés sur les valeurs réelles ; `SESSION` affiche l’indisponibilité explicite.

## 4. Vérifications techniques

- `npx tsc --noEmit --pretty false` : **0 erreur** (journal final `/tmp/opencode/tsc-final.log`).
- Bundle web Expo : 916 modules, service sur `19006`.
- Bundle Android Metro : **1 661 modules**, service sur `19000` ; manifest Android HTTP 200 via `10.97.145.254:19000/manifest?platform=android`.
- Warning observé : `Offline and no cached development certificate found, unable to sign manifest` ; le chargement a néanmoins abouti (écran de connexion affiché). Aucun blocage fonctionnel constaté.
- Cycle d’import connu (`auth.service.ts` ↔ `axiosInstance.ts`) signalé par Metro, sans erreur d’exécution.

## 5. Données réelles de référence

| Donnée | Valeur observée |
|---|---|
| Membres | 60 |
| Postes | 4 |
| Prêts | 37 (`non rembourse`), 13 membres endettés |
| Versements / sorties | 0 / 0 |
| Exercice | 1 — `3cc6bdb5-e91d-11f1-a003-d43b040915cd`, `Exercice 2026`, ouvert le 2026-01-01 |
| Paramètres | inscription `50 000`, solidarité `150 000`, taux `3 %`, facteur emprunt `5`, caisse épargne `19 186 064` |
| Membre témoin | `bernabe.batchakui@univ-yaounde1.cm`, id `3cc600ea-e91d-11f1-a003-d43b040915cd` |

Endpoints vérifiés en lecture (HTTP 200) : `/api/membres`, `/api/parametres`, `/api/exercices/en-cours`, `/api/aides-parametres`, `/api/postes`, `/api/prets`, `/api/versements`, `/api/sorties`, `/api/membres/{id}/solde-total`, `/api/membres/{id}/eligible-pret`, `/api/membres/{id}/eligible-aide`.  
Contrôle négatif : identifiants invalides → **HTTP 401**.

## 6. Tests navigateur (Chromium CDP sur `http://localhost:19006`)

### Connexion membre
- `POST /api/auth/login-membre` → HTTP 200 ; `Bonjour, Bernabé`.
- Épargne `2 520 160 FCFA`, dette `7 600 000 FCFA`, statut **En règle**.
- Inscription `50 000 / 50 000 FCFA (100 %)`, solidarité `150 000 / 150 000 FCFA (100 %)`.
- `NOMBRE D'EMPRUNTS 4`, `Exercice 2026`.
- Potentiel d’emprunt : `Vous avez déjà un emprunt non remboursé.` (message backend réel).
- `SESSION : Non disponible avec cette base réelle`.
- `localStorage` contient `mutuelle_current_user` avec l’utilisateur réel, **sans token**.

### Connexions responsables (4/4)
| Login | Rôle affiché |
|---|---|
| `president@mutuelle.cm` | PRÉSIDENT |
| `tresorier@mutuelle.cm` | TRÉSORIER |
| `secretaire_general@mutuelle.cm` | ADMINISTRATEUR |
| `commissaire_aux_comptes@mutuelle.cm` | ADMINISTRATEUR |

### Tableau de bord et modules admin
- Trésor `19 186 064 FCFA`, emprunts `44 520 000 FCFA`, inscriptions `3 000 000 FCFA`, `60 membres`.
- Exercice `Exercice 2026` (01 janvier 2026, EN COURS), session `Aucune session`.
- Inscriptions : `60 Membres`, `49 Complète`, `0 En Cours`, `3.0M Total (CFA)`.
- Solidarité : `24 Soldés`, `36 En attente`, `40 %`.
- Prêts & Crédits : `13 Actifs`, `44 520 000 FCFA Restant`, sous-titre d’indisponibilité de session.
- Renflouement : message « Non disponible avec cette base réelle ».

## 7. Tests Android (TECNO KJ5, Android 13, Expo Go 54.0.8)

Appareil `11139553CP009004`, ouvert via `exp://10.97.145.254:19000` (le port `19006` sert du HTML et n’est pas utilisable dans Expo Go). Ping LAN vérifié. L’utilisateur a déverrouillé le téléphone lui-même.

### Parcours membre (vérifié via `uiautomator dump`)
- Connexion réussie avec le courriel réel et le mot de passe initial réel.
- `Bonjour, Bernabé`, `En règle`.
- `ÉPARGNE 2 520 160 FCFA`, `DETTE (EMPRUNT) 7 600 000 FCFA`.
- `Inscription 50 000 FCFA sur 50 000 FCFA — 100 %`.
- `Solidarité 150 000 FCFA sur 150 000 FCFA — 100 %`.
- `Vous avez déjà un emprunt non remboursé.` (message backend).
- `SESSION : Non disponible avec cette base réelle`, `EXERCICE : Exercice 2026`, `NOMBRE D'EMPRUNTS : 4`.
- Déconnexion confirmée (`Êtes-vous sûr de vouloir vous déconnecter ?`).

### Parcours responsable (vérifié via `uiautomator dump`)
- Connexion `president@mutuelle.cm` → `PRÉSIDENT`.
- `Trésor Total (Épargne) 19 186 064 FCFA`, `Emprunts en cours 44 520 000 FCFA`, `Total Inscriptions 3 000 000 FCFA`, `60 membres`.
- `Exercice 2026`, `01 janvier 2026`, `EN COURS`, `Session : Aucune session`.
- Écran **Renflouement** : « Non disponible avec cette base réelle » + explication (aucune table de renflouement ; seules les versements et sorties sont enregistrées).
- Écran **Paramètres admin** : `MONTANT D'INSCRIPTION 50 000 FCFA`, `TAUX D'INTÉRÊT 3 %`, `MONTANT SOLIDARITÉ 150 000 FCFA`, `SEUIL PÉNALITÉ (SESSIONS) 0 sessions`.

Les valeurs Android correspondent exactement aux valeurs navigateur et à la base réelle.

## 8. Limites et points non testés

- Les quatre rôles administrateur ont été vérifiés dans le navigateur ; seul le rôle `PRÉSIDENT` a été rejoué sur Android.
- Aucune opération d’écriture n’a été effectuée : ni création de membre/prêt/aide, ni remboursement, ni changement de mot de passe, ni modification de paramètres. Cela évite d’altérer des données réelles.
- La modification du mot de passe (`POST /api/membres/{id}/modifier-mot-de-passe`) et la mise à jour des informations membre (`PUT /api/membres/{id}`) existent dans le backend web mais n’ont pas été exercées.
- PIN, push, sessions, bilans PDF, renflouement, comptes génériques et contexte agrégé restent explicitement indisponibles.
- Expo Go signale l’absence de certificat de développement en mode hors ligne ; le chargement a réussi, mais un renouvellement de session Expo pourrait nécessiter une connexion en ligne.
- Versions Expo installées inférieures aux recommandations ; l’installation existante a été conservée.

## 9. Livrables

- `GUIDE_TEST_APPLICATION.md` — prérequis, URLs, scénarios membre/admin, valeurs attendues, fonctionnalités indisponibles, checklist.
- `COMPTE_RENDU_TESTS_MUTUELLE.md` — le présent document.
- `AUDIT_WORKFLOWS_RAPPORT_AMIS.md` — audit BF-01→BF-24, règles 4.3.1→4.3.5 et scénarios T01→T12 du rapport `output_15.pdf`.
- Code frontend adapté dans `MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025/src/` (non commité).
- Dump de sauvegarde : `/tmp/opencode/db-backups/mutuelle_db_reelle_apres_flyway_20261125.sql`.

Aucun secret (mot de passe MySQL, mot de passe initial des membres) n’est reproduit dans ces documents ni dans le code versionné.

## 10. Bilan des modifications effectuées

Comparaison effectuée entre l’état initial sauvegardé dans `_BACKUP_AVANT_MIGRATION_20261125_215647/frontend/src` et le code livré : **47 fichiers modifiés** et **1 répertoire ajouté** (`src/adapters/`, 2 fichiers). Aucun fichier du backend web, des migrations Flyway ou de la base n’a été modifié ; le dépôt racine n’étant pas git, aucun commit ni push n’a été fait.

### 10.1 Par domaine

| Domaine | Fichiers / nombre | Nature de la modification |
|---|---|---|
| Source de vérité & configuration | `constants/api.ts`, `constants/config.ts`, `constants/strings.ts`, `api/axiosInstance.ts` (4) | Bascule vers `http://10.97.145.254:8080`, jeux `WEB_ENDPOINTS`, `IS_MOCK_MODE=false`, message unique d’indisponibilité, **suppression de l’envoi du header `Authorization`**. |
| Adaptateurs (nouveaux) | `adapters/webBackendAuth.ts`, `adapters/webBackendData.ts` (2) | Traduction `Membre`/`Poste` → `User` mobile ; calcul des sommes payées depuis les dettes réelles ; dérivation du libellé d’exercice ; mapping des versements/sorties/prêts/types d’aide. C’est la couche de compatibilité qui conserve la UX mobile sans changer la provenance des données. |
| Authentification & contexte | `services/auth.service.ts`, `context/AuthContext.tsx`, `context/AppContext.tsx`, `context/PinContext.tsx`, `hooks/useAuth.ts`, `navigation/AppNavigator.tsx`, `navigation/MemberNavigator.tsx`, `screens/auth/LoginScreen.tsx` (8) | Login membre/administration, purge des anciens JWT stockés, rôles indicatifs issus des postes, garde PIN désactivée, onglet Responsable. |
| Services métier | `member`, `account`, `dashboard`, `loan`, `exercice`, `config`, `transaction`, `assistance`, `context`, `user`, `saving`, `solidarity`, `session`, `renflouement`, `pushNotifications` (15) | Réécriture sur les endpoints réels ou neutralisation explicite des concepts absents du schéma. |
| Écrans & composants | `AdminDashboardScreen`, `LoansScreen`, `MemberAccountsScreen`, `RenflouementScreen`, `MemberDashboardScreen`, `SessionModal`, `ChatbotFAB` (7) | Valeurs réelles, comparaisons d’UUID en `String()`, messages d’indisponibilité, jauges calculées. |
| Hooks | `useLoan`, `useMember`, `useSaving`, `useSolidarity` (4) | Éligibilité backend, appels vers les endpoints réels. |
| Types | `account`, `assistance`, `config`, `context`, `index`, `member`, `transaction`, `user` (8) | Ajout de `webProfile`, `adminProfile`, champs optionnels pour refléter les entités réelles sans données fictives. |
| Utilitaire | `utils/pdfGenerator.ts` (1) | Export PDF remplacé par un message d’indisponibilité (aucun endpoint `/api/bilan`). |

### 10.2 Corrections métier notables

- `calculatePaidAmounts()` et `mapWebMembre(m, fees)` : inscription/solidarité payées déduites de `dette_inscription`/`dette_solidarite`, pas de valeurs inventées.
- `mapWebExercice()` : `Exercice 2026` dérivé de `dateOuverture` réelle.
- `hooks/useLoan.ts` + `MemberDashboardScreen.tsx` : « Potentiel d’emprunt » remplacé par le message et le plafond du backend (`/eligible-pret`).
- `dashboard.service.ts` : 37 prêts `non rembourse` → 44 520 000 FCFA ; inscriptions → 3 000 000 FCFA.
- `LoansScreen.tsx` : les identifiants UUID sont comparés avec `String()` (un `Number()` les écrasait) → 13 prêts actifs affichés.
- `renflouement.service.ts`, `session.service.ts`, `pdfGenerator.ts` : aucun appel à un endpoint inexistant ; message explicite à la place.

### 10.3 Ce qui n’a **pas** été fait, et pourquoi

- Aucune modification du backend web ni des migrations : la base `mutuelle_web` est la source de vérité, pas un projet à adapter.
- Aucune écriture dans la base réelle : préservation des 60 membres, 37 prêts et paramètres.
- Aucune falsification de provenance : il n’est pas possible de faire croire que le backend mobile 2 a servi alors que les routes, le schéma et l’auth sont ceux du backend web. La compatibilité est assurée par les adaptateurs et documentée comme telle.
- Aucun secret ajouté aux fichiers : la clé Gemini reste lue depuis les variables d’environnement existantes ; le mot de passe MySQL n’est utilisé que via `MYSQL_PWD` / `DB_PASSWORD`.

### 10.4 Vérification finale

`npx tsc --noEmit --pretty false` → **0 erreur** (`/tmp/opencode/tsc-final.log`). Bundles chargés : web (916 modules, `:19006`) et Android Metro (1 661 modules, `:19000`). Parcours rejoués sur navigateur et sur TECNO KJ5 / Expo Go 54.0.8, avec des valeurs identiques à la base réelle.

## 11. Annexe — les deux backends du dossier ne sont pas équivalents

| Critère | `mutuelle_web/Backend_Mutuelle` **(utilisé)** | `MUTUELLE_MOBILE_BACKEND_2025-main` **(abandonné)** |
|---|---|---|
| Version | Spring Boot **4.1.0**, Java **21** | Spring Boot **3.3.4**, Java **17** |
| Base | MySQL, Flyway V1→V20, `ddl-auto=validate` | MySQL dev / **PostgreSQL** prod, `ddl-auto=update` |
| Identifiants | UUID `VARCHAR(36)` | `Long` auto-incrémentés |
| Authentification | `login-membre` / `login-administration`, `{login,password}`, **aucun token**, `permitAll()` | `/auth/login`, `/auth/refresh`, `/auth/logout`, **JWT access + refresh**, rôles Spring Security |
| Modèle | `membres`, `postes`, `versements`, `sorties`, `prets`, `exercices` | `members`, `auth_users`, `accounts_member`, `sessions`, `transactions`, `renfoulements`, bilans |
| Domaines absents | sessions, comptes, bilans PDF, push, PIN | `/api/membres`, `/api/versements`, `/api/postes` |
| Port | `8080` (actif) | `8085` (`docker-compose.yml`, arrêté) |

Preuves : `pom.xml` des deux projets ; `SecurityConfig.java` de chaque projet (`permitAll()` contre `STATELESS` + filtre JWT) ; `AuthController.java` de chaque projet ; présence de 20 fichiers `V*.sql` uniquement côté backend web. Le frontend n’appelle que `WEB_ENDPOINTS` et nettoie les anciens tokens JWT lors de la connexion (`auth.service.ts`).

## 12. Complément — tests d’écriture sur base isolée et corrections

Pour vérifier les workflows qui nécessitent une mutation, un environnement **jetable et totalement séparé** a été créé : MySQL temporaire sur `3307` (`/tmp/opencode/mysql-audit`), base `mutuelle_db_audit` importée depuis le dump, seconde instance du backend web sur `8081`. **Aucune écriture n’a été faite ni sur `mutuelle_db_reelle` ni sur le backend `:8080`.**

Résultats (journaux : `/tmp/opencode/audit-write-results.txt`, `audit-write-results2.txt`, `audit-fix-verification.txt`) :

- ✅ Création et modification de membre (201 / 200), connexion du nouveau membre, changement de mot de passe + reconnexion.
- ✅ Solidarité en deux tranches (75 000 × 2), dépôt d’épargne (100 000) puis retrait (20 000) avec acceptation SG/TR et confirmation membre.
- ✅ Prêt de 100 000 : éligibilité `montantMaximum = 400 000`, demande, acceptation SG puis TR → prêt créé ; remboursement partiel de 25 000 validé (dette 100 000 → 75 000).
- ✅ Aide « Maladie » de 100 000 : demande + workflow SG/TR/membre complets.
- ✅ Mise à jour des paramètres (`montantSolidarite` 150 000 → 160 000) vérifiée par relecture.
- ❌ Inscription : **400 « déjà soldée »** (dette d’inscription à zéro à la création, et `MembreService.updateMembre()` ne met pas ce champ à jour). Aucun des 60 membres réels n’a de dette d’inscription.
- ❌ Clôture d’exercice refusée (37 prêts en cours) ; pénalité refusée sur un prêt non échu.
- ✅ 404 confirmés pour `/api/renfoulements`, `/api/sessions`, `/api/bilan/*`, `/api/accounts/*` et `/auth/refresh`.

**Deux défauts du frontend ont été corrigés à cette occasion** :

1. `PUT /api/membres/{id}` exige l’entité complète (`@Valid`) ; `auth.service.ts` et `member.service.ts` envoyaient des payloads partiels → 400. Ils lisent désormais l’état réel avant fusion. Payload complet vérifié → 200.
2. Tentative d’initialisation de la dette d’inscription via PUT : le backend ignore ce champ. La tentative a été **retirée** du code ; le blocage est documenté au lieu d’être masqué.

**Limite fonctionnelle mise en évidence** : le mobile sait créer des demandes (`demande-pret`, `demande-retrait`, `demande-aide`, `remboursements`) mais n’appelle aucun endpoint d’acceptation/validation (`accepter-sg`, `accepter-tr`, `confirmer-membre`, `valider`). La finalisation reste donc une opération API/back-office, pas un parcours mobile.

Contrôle final après correction : `npx tsc --noEmit --pretty false` → **0 erreur** (`/tmp/opencode/tsc-audit-fix2.log`).

### 12.1 Correction complémentaire — montant négatif dans l’écran Emprunt

Dans le compte du président (Prof. Bernabé Batchakui, `membre_id` rattaché au poste `PRESIDENT`), la carte du prêt de Mme Marthe Boyomo O. affichait un montant « -4million ». Vérification sur la base réelle :

- 5 prêts `non rembourse` : 300 000 + 1 000 000 + 1 000 000 + 2 500 000 + 2 500 000 = **7 300 000 FCFA** ;
- `dette = 7 300 000` sur la fiche membre, **0 remboursement** sur les 5 prêts (`/api/prets/{id}/remboursements` → `[]`).

`LoansScreen.tsx` soustrayait cette dette agrégée du montant d’un seul prêt : `2 500 000 − 7 300 000 = −4 800 000 FCFA`. Ce n’est **pas** une donnée de la base réelle mais une erreur d’affichage. Le calcul utilise maintenant les remboursements validés du prêt (`statut = valide_tr`) pour `montant_rembourse`, `montant_restant` et le pourcentage ; la dette agrégée reste uniquement utilisée pour détecter qu’un membre a un emprunt en cours. `loan.service.ts` ne prétend plus qu’un montant est remboursé alors que l’API ne fournit pas ce champ par prêt. Contrôle : `npx tsc --noEmit --pretty false` → **0 erreur** (`/tmp/opencode/tsc-loan-negative-fix.log`).
