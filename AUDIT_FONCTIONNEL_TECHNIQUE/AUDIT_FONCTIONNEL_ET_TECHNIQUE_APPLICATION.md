# Audit fonctionnel et technique — Application Mutuelle Mobile

## Livrable pour la préparation du cahier des charges de la prochaine version

| Champ | Valeur |
|---|---|
| Objet | Audit fonctionnel et technique de l’application présente dans `/home/x/Bureau/MUTUELLE_MOBILE` |
| Date de l’audit | 26 novembre 2026 |
| Version du livrable | 1.0 — audit lecture seule |
| Dossier de livraison | `AUDIT_FONCTIONNEL_TECHNIQUE/` |
| Fichier principal | `AUDIT_FONCTIONNEL_ET_TECHNIQUE_APPLICATION.md` |
| Document de référence déclaratif | `output_15.pdf` (Rapport Final, année académique 2025/2026) |
| Backend source de vérité | `mutuelle_web/Backend_Mutuelle` |
| Frontend source de vérité | `MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025` |
| Base de données réelle | `mutuelle_db_reelle` (interrogée uniquement en lecture) |
| Régime d’intervention | **Aucune modification** du code, de la configuration, de la base, des comptes ou des fichiers existants ; aucune migration lancée ; aucun service arrêté |
| Confidentialité | Aucun mot de passe, jeton, secret, email personnel, téléphone ni identifiant nominatif n’est reproduit dans ce document |

---

## Table des matières

1. [Introduction](#1-introduction)
2. [Synthèse exécutive](#2-synthèse-exécutive)
3. [Analyse préalable du projet](#3-analyse-préalable-du-projet)
4. [Audit fonctionnel détaillé par module](#4-audit-fonctionnel-détaillé-par-module)
5. [Analyse approfondie des workflows](#5-analyse-approfondie-des-workflows)
6. [Audit de la base de données et des échanges avec le backend](#6-audit-de-la-base-de-données-et-des-échanges-avec-le-backend)
7. [Bilan des manquements par rapport au rapport de référence](#7-bilan-des-manquements-par-rapport-au-rapport-de-référence)
8. [Analyse des comptes fictifs et des données de démonstration](#8-analyse-des-comptes-fictifs-et-des-données-de-démonstration)
9. [Perspectives d’amélioration](#9-perspectives-damélioration)
10. [Analyse comparative finale : déclaré, implémenté, fonctionnel](#10-analyse-comparative-finale-déclaré-implémenté-fonctionnel)
11. [Conclusion générale](#11-conclusion-générale)
12. [Annexes](#12-annexes)

---

## 1. Introduction

### 1.1 Objectif

Le présent audit a pour objet de dresser une photographie **rigoureuse, objective et exploitable** de l’application Mutuelle Mobile telle qu’elle existe réellement dans le dossier audité. Il doit servir de fondation à la rédaction du cahier des charges d’une prochaine version. Il ne s’agit donc ni d’une recette, ni d’une simple synthèse documentaire, ni d’une validation automatique des affirmations d’un rapport : chaque fonctionnalité est examinée selon quatre dimensions distinctes.

### 1.2 Périmètre

Le périmètre comprend :

- la structure complète du dossier racine ;
- le frontend Expo/React Native réellement utilisé ;
- le backend Spring Boot réellement connecté à la base de données réelle ;
- l’ancien backend, les sauvegardes et les documents existants, uniquement comme éléments de contexte ;
- le rapport de référence `output_15.pdf` ;
- la base de données réelle `mutuelle_db_reelle`, **en lecture seule** ;
- les endpoints réellement exposés par le backend sur `http://127.0.0.1:8080` ;
- le rendu observable dans le navigateur de développement Expo Web via Chrome DevTools Protocol, sans écriture ;
- la vérification statique TypeScript (`npx tsc --noEmit --pretty false`).

Sont exclus : toute modification de source, toute écriture en base, toute migration, toute suppression de compte ou de fichier, toute correction automatique, tout commit/push et tout arrêt de service.

### 1.3 Règles de preuve et vocabulaire

| Statut | Définition adoptée dans cet audit |
|---|---|
| **Déclaré** | L’élément figure dans `output_15.pdf` ou dans un document du dossier. Cela ne prouve pas son existence dans le code. |
| **Implémenté** | Du code source réel met en œuvre tout ou partie de l’élément, vérifiable par un fichier et une ligne précis. |
| **Fonctionnel** | L’élément a été observé en fonctionnement réel : appel HTTP réussi, rendu d’écran cohérent ou comportement vérifié sans écriture. |
| **Manquant** | Aucun code, aucune table, aucun endpoint ni aucun service réel ne correspond à l’élément déclaré. |
| **Non vérifié** | L’élément nécessite une authentification, une manipulation manuelle, un secret, un environnement de production ou une ressource indisponible ; il n’est pas compté comme fonctionnel. |
| **Neutralisé** | Le code existe mais est volontairement rendu indisponible en mode backend réel (`USE_REAL_WEB_BACKEND = true`). |
| **Partiellement** | Une partie de la chaîne existe (par exemple création côté backend) mais la chaîne complète n’est pas opérationnelle (validation, affichage, persistance ou sécurité manquante). |

 Une affirmation documentaire n’est jamais utilisée comme preuve d’implémentation. Un audit antérieur n’est jamais utilisé comme preuve de fonctionnement actuel sans revérification.

### 1.4 Avertissement de confidentialité

La base auditée contient des données personnelles réelles et des hachages de mots de passe. Aucune valeur individuelle n’est reproduite. Les exemples sont anonymisés sous la forme « membre A », « membre B », etc. Les hachages, jetons, emails, numéros de téléphone, identifiants UUID individuels et valeurs de secrets ne sont pas reportés. Lorsqu’un secret est mentionné, seule son existence ou son emplacement est indiqué, jamais sa valeur.

### 1.5 Sources utilisées

| Catégorie | Source | Usage |
|---|---|---|
| Référence déclarative principale | `output_15.pdf` ; texte extrait dans `/tmp/opencode/output_15.txt` (2 854 lignes) | Inventaire des besoins BF-01→BF-24, règles 4.3.1→4.3.5, scénarios T01→T12, contradictions internes |
| Documents secondaires | `AUDIT_WORKFLOWS_RAPPORT_AMIS.md`, `COMPTE_RENDU_TESTS_MUTUELLE.md`, `GUIDE_TEST_APPLICATION.md` | Historique des constats ; non utilisés comme preuve unique |
| Frontend | `MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025/` | Code source réellement utilisé |
| Backend | `mutuelle_web/Backend_Mutuelle/` | Code source réellement utilisé |
| Base | `mutuelle_db_reelle`, `information_schema`, `SHOW CREATE TABLE`, `COUNT(*)` et agrégats | État réel des données, sans lecture de lignes personnelles |
| Runtime | `curl` sur `:8080`, `/v3/api-docs`, CDP sur `:9222`, Expo Web sur `:19006` | Vérification fonctionnelle en lecture seule |
| Compilation | `npx tsc --noEmit --pretty false` dans le frontend | Contrôle statique sans erreur |

---

## 2. Synthèse exécutive

### 2.1 Verdict global

L’application livrée n’est pas la solution décrite par `output_15.pdf`. Elle repose sur un socle réel cohérent — Spring Boot, MySQL, Flyway, entités membres/prêts/exercices/paramètres — et sur un frontend qui consomme effectivement ce socle. Mais plusieurs piliers déclarés dans le rapport sont absents ou neutralisés : sessions, agapè, module de renflouement (seul un calcul simplifié est appliqué à l’ouverture d’exercice), bilans, export PDF, JWT/RBAC, PIN opérationnel, proxy Gemini et historique transactionnel complet.

Le produit actuel doit donc être considéré comme **une version intermédiaire fonctionnelle sur un sous-ensemble de besoins**, et non comme la version validée décrite dans le rapport. Le futur cahier des charges doit arbitrer explicitement : soit compléter ces modules, soit les retirer formellement du périmètre.

### 2.2 Faits marquants vérifiés

| Domaine | Constat vérifié | Preuve |
|---|---|---|
| Source de vérité | Le frontend force `USE_REAL_WEB_BACKEND = true`, `IS_MOCK_MODE = false` et utilise `WEB_ENDPOINTS` | `MUTUELLEFRONT-main/.../src/constants/api.ts:7-12`, `:100-128` |
| Backend réel | Spring Boot `4.1.0`, Java `21`, MySQL, Flyway V1→V20, `ddl-auto=validate` | `mutuelle_web/Backend_Mutuelle/pom.xml:7-30`, `src/main/resources/application.properties:7-30` |
| Sécurité | `anyRequest().permitAll()`, CSRF désactivé, CORS toutes origines ; aucun header `Authorization` envoyé | `SecurityConfig.java:14-23`, `WebConfig.java:16-36`, `src/api/axiosInstance.ts:34-46` |
| Données réelles | 60 membres, 4 postes, 37 prêts, 1 exercice en cours, 0 versement, 0 sortie, 0 remboursement | `GET /api/membres`, `/api/postes`, `/api/prets`, `/api/versements`, `/api/sorties`, `/api/remboursements` |
| Agrégats | Caisse épargnes 19 186 064 FCFA ; dette totale 44 520 000 FCFA | `GET /api/parametres`, `GET /api/membres`, agrégats `curl` du 26/11/2026 |
| Rendu admin | Après rechargement, le tableau de bord affiche 60 membres et la caisse épargnes correcte | Observation CDP sur `:19006` après `Page.reload` |
| Prêts | Le montant négatif antérieur n’apparaît plus sur une fiche de prêt après correction de `LoansScreen` ; `RepaymentsScreen` conserve toutefois des calculs discutables | `src/screens/admin/LoansScreen.tsx:192-206` ; `src/screens/admin/RepaymentsScreen.tsx:338,391-392,980-981` ; observation CDP |
| Absences confirmées | `/api/sessions`, `/api/renfoulements`, `/api/bilan/*`, `/api/accounts/*` répondent 404 ; `/api/remboursements` en GET répond 405 | `curl` sur `:8080` |
| TypeScript | 0 erreur de compilation | `/tmp/opencode/tsc-audit-final-readonly.log` |
| Qualité du rapport | `output_15.pdf` annonce 42 scénarios et couverture 100 %, mais son propre tableau n’en contient que 12, dont 1 en échec ; le backend ne déclare que 16 `@Test`, non exécutés pendant l’audit | `/tmp/opencode/output_15.txt:2260-2317`, `:2712-2713` ; `src/test/java/com/mutuelle/api/ApiApplicationTests.java` |

### 2.3 Forces du socle actuel

1. Le backend est réellement démarré et connecté à une base structurée par 20 migrations Flyway applicables et cohérentes avec le schéma.
2. Les montants monétaires principaux sont stockés en `DECIMAL(15,2)` et calculés côté backend avec `BigDecimal`.
3. Les endpoints réels sont documentés par OpenAPI (`/v3/api-docs`) et couvrent les opérations de base sur membres, versements, sorties, prêts, remboursements, exercices et paramètres.
4. Le frontend ne contient plus de mode mock actif et consomme les endpoints réels du backend web.
5. Une correction récente a supprimé l’affichage d’un montant de prêt négatif dans `LoansScreen`, causé par la soustraction de la dette agrégée du membre du montant d’un prêt individuel ; le même calcul problématique subsiste dans `RepaymentsScreen`.

### 2.4 Manquements structurants

1. **Sécurité absente en pratique** : authentification sans token, sans session serveur, sans autorisation par rôle ; `permitAll` expose toutes les opérations, y compris les écritures.
2. **Écart majeur avec le rapport** : sessions, agapè, module de renflouement (hors calcul simplifié d’ouverture), bilans, export PDF, PIN et proxy Gemini ne sont pas opérationnels.
3. **Traçabilité faible** : la base contient 60 membres, 37 prêts et des montants injectés, mais aucune ligne dans `versements`, `sorties` ou `remboursements`. Les états actuels ne sont pas reconstructibles par l’historique des opérations.
4. **Couche frontend partiellement reconstruite** : le contexte applicatif fabrique localement des valeurs neutres pour les concepts absents (`currentSession: null`, `borrowingCeilingIntervals: []`, `totalRenfoulement: 0`).
5. **Incohérences de workflow** : l’assistance est bloquée par l’absence de session ; la création d’un remboursement est annoncée comme réussie avant validation du trésorier ; la modification de l’email et du PIN lève une erreur « indisponible ».
6. **Fiabilité documentaire faible** : le rapport de référence contient des contradictions internes et des affirmations de tests non étayées par des preuves dans le dossier.

---

## 3. Analyse préalable du projet

### 3.1 Structure complète du dossier

| Élément | Nature | Rôle réel / statut |
|---|---|---|
| `MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025/` | Application Expo/React Native/TypeScript | Frontend source de vérité, mode backend réel actif |
| `mutuelle_web/Backend_Mutuelle/` | Projet Spring Boot/Maven | Backend source de vérité, connecté à la base réelle |
| `MUTUELLE_MOBILE_BACKEND_2025-main/` | Ancien projet Spring Boot | Abandonné ; contient une configuration et un jeu de données distincts, non visés par le frontend actuel |
| `_BACKUP_AVANT_MIGRATION_20261125_215647/` | Sauvegarde datée du 25/11/2026 | Copie historique ; ne décrit pas l’état courant |
| `output_15.pdf` | Rapport final 2025/2026 | Référence déclarative principale |
| `AUDIT_WORKFLOWS_RAPPORT_AMIS.md` | Audit antérieur | Document secondaire, daté du 26/11/2026 08:41 |
| `COMPTE_RENDU_TESTS_MUTUELLE.md` | Compte rendu de migration/tests | Document secondaire, daté du 26/11/2026 08:41 |
| `GUIDE_TEST_APPLICATION.md` | Guide de test | Document secondaire plus ancien, 26/11/2026 01:34 |
| `AUDIT_FONCTIONNEL_TECHNIQUE/` | Dossier créé pour ce livrable | Contient le présent audit et ses dérivés ; aucun document existant n’a été écrasé |

### 3.2 Technologies utilisées

#### Frontend

| Technologie | Version / dépendance | Preuve |
|---|---|---|
| Expo | `^54.0.27` | `MUTUELLEFRONT-main/.../package.json:27` |
| React | `19.1.0` | `package.json:39` |
| React Native | `0.81.5` | `package.json:42` |
| TypeScript | `~5.9.2` | `package.json:60` |
| React Query | `^5.90.12` | `package.json:17` |
| Axios | `^1.13.2` | `package.json:23` |
| AsyncStorage | `2.2.0` | `package.json:24` |
| expo-secure-store | `~15.0.8` | `package.json:25` |
| Zustand | `^5.0.10` | `package.json:54` |
| React Navigation | bottom-tabs `^7.8.11`, native `^7.1.24`, native-stack `^7.8.5`, stack `^7.6.11` | `package.json:18-21` |
| Google Generative AI | `@google/generative-ai ^0.24.1`, `@google/genai ^1.38.0` | `package.json:12`, `:31` |
| Scripts | `start`, `android`, `ios`, `web`, `sync` ; aucun script `test` ni `lint` | `package.json:5-11` |

Deux anomalies de déclaration sont relevées : la dépendance `all: ^0.0.0` est déclarée sans usage métier identifié, et `@expo/vector-icons` est importé massivement alors qu’il n’apparaît pas explicitement dans `package.json` (`package.json:12-55` ; ex. `src/components/StatusChangeModal.tsx:6`).

#### Backend

| Technologie | Valeur | Preuve |
|---|---|---|
| Spring Boot | `4.1.0` | `mutuelle_web/Backend_Mutuelle/pom.xml:7-8` |
| Java | `21` | `pom.xml:30` |
| JPA/Hibernate | `spring-boot-starter-data-jpa` | `pom.xml:39` |
| Security | `spring-boot-starter-security` | `pom.xml:43` |
| Validation | `spring-boot-starter-validation` | `pom.xml:47` |
| Web MVC | `spring-boot-starter-webmvc` | `pom.xml:51` |
| Flyway | `spring-boot-starter-flyway`, `clean-disabled=true` | `pom.xml:67`, `application.properties:26` |
| Base | MySQL via `com.mysql.cj.jdbc.Driver` | `application.properties:7-11` |
| API docs | Springdoc/OpenAPI exposé sur `/v3/api-docs` | Observation HTTP `:8080/v3/api-docs` |

### 3.3 Architecture générale

```mermaid
flowchart LR
    U[Utilisateur mobile / web] --> FE[Expo React Native\nAppContext + React Query + Axios]
    FE -->|HTTP JSON sans Authorization| BE[Spring Boot 4.1\nBackend_Mutuelle :8080]
    BE --> SV[Services métier\nMembre / Versement / Sortie / Pret / Remboursement / Exercice]
    SV --> RP[Repositories JPA]
    RP --> DB[(MySQL mutuelle_db_reelle\nFlyway V1 -> V20)]
    BE --> DOC[/v3/api-docs/]
    FE --> CDP[Expo Web :19006\nobservé via CDP :9222]
    OLD[MUTUELLE_MOBILE_BACKEND_2025-main] -. non utilisé .-> FE
```

Lecture de l’architecture :

1. Le frontend n’appelle pas l’ancien backend.
2. Le frontend construit côté client un contexte applicatif à partir de quelques endpoints réels.
3. Les concepts absents du schéma sont remplacés par des valeurs neutres.
4. Le backend expose 61 opérations documentées, mais sans contrôle d’accès effectif.
5. La base est la source des états courants, mais pas de l’historique complet des opérations.

### 3.4 Modules et fonctionnalités

| Module | Objectif déclaré | État réel résumé |
|---|---|---|
| Authentification | Connexion sécurisée des quatre acteurs | Connexion réelle mais sans token ni RBAC serveur |
| Membres / inscriptions | CRUD membre, inscription soldée | Création, lecture et modification réelles ; suppression absente ; inscription sous forme de versement en attente |
| Solidarité | Contribution en tranches indépendante des sessions | Endpoint de versement réel ; suivi par membre ; dette agrégée conservée |
| Épargne | Dépôts/retraits libres, trésor | Dépôt réel, retrait sous forme de `sortie` en attente de validation ; caisses agrégées |
| Prêts | Emprunt éligible, 97 % versés, 3 % redistribués | Prêts réels ; éligibilité backend ; intérêts déduits à l’octroi ; redistribution par session absente |
| Remboursements | Remboursement partiel/total, pénalité | Création backend puis validation trésorier ; UI annonce le succès trop tôt ; pénalité disponible |
| Assistances | Aides conditionnées à l’éligibilité | Backend partiel ; création frontend bloquée par `currentSession: null` |
| Exercices | Ouverture/clôture annuelle | Endpoints réels ; unicité de l’exercice en cours ; clôture bloquée si prêts en cours |
| Sessions / agapè | Périodes mensuelles, agapè 45 000 | Absentes de la base et du backend ; service frontend neutralisé |
| Renflouement | Calcul en fin d’exercice | Absent ; écran affiche « Non disponible avec cette base réelle » |
| Bilans / export | Bilan global, exercice, session, PDF | Absent ; `pdfGenerator` affiche « Export indisponible » |
| Paramètres | Configuration monétaire globale | Partiel ; champs agapè et seuil de pénalité ignorés |
| Chatbot | Assistant contextuel via proxy backend | Client Gemini direct ; clé exposée côté configuration ; proxy absent |
| PIN / push | Sécurité mobile et notifications | Neutralisés en mode backend réel |

### 3.5 Acteurs et rôles

| Acteur | Déclaré dans `output_15.pdf` | Réellement implémenté | Fonctionnel en pratique |
|---|---|---|---|
| Secrétaire Général | Seul rôle en écriture, CRUD complet (`/tmp/opencode/output_15.txt:431-432`, `:739-744`) | Intitulé présent dans `postes` ; aucun contrôle backend spécifique | Non vérifié comme role effectif ; l’UI ne distingue pas ce rôle |
| Président | Lecture seule du tableau de bord (`:433`, `:745-748`) | `isReadOnly = adminRole === 'PRESIDENT'` dans plusieurs écrans (`src/screens/admin/AdminDashboardScreen.tsx:381`, `LoansScreen.tsx:112`) | Partiellement : contrôle côté client uniquement |
| Trésorier | Lecture seule (`:434`, `:745-748`) | Intitulé présent ; `InscriptionsScreen` ajoute `TRESORIER` en lecture seule (`InscriptionsScreen.tsx:1215`) | Partiellement ; pas d’autorisation serveur |
| Commissaire aux comptes | Présent dans les documents secondaires, pas dans la liste BF principale | Intitulé présent dans `postes` | Aucun comportement différencié identifié |
| Membre | Tableau de bord personnel, profil, chatbot (`:435-436`, `:749-752`) | `role: "MEMBRE"` forcé par l’adaptateur (`src/adapters/webBackendAuth.ts:39`) | Partiellement : écrans accessibles, mais certaines fonctions neutralisées |
| Administrateur | Terme générique de l’ancienne version | `is_administrateur` pilote le navigateur (`src/navigation/AppNavigator.tsx:60-63`) | Connexion administrative fonctionnelle, sans contrôle serveur |

**Constat important** : les rôles sont des chaînes issues de la table `postes` et servent à des contrôles d’interface. Aucun filtre Spring Security, aucune annotation `@PreAuthorize`, aucun token et aucune session serveur n’a été identifié dans le backend réel. La séparation des droits déclarée dans le rapport n’est donc pas appliquée techniquement.

### 3.6 Authentification et gestion des droits

| Mécanisme | Déclaré | Implémenté | Fonctionnel / observation |
|---|---|---|---|
| Login membre | Identifiants + PIN (BF-19) | `POST /api/auth/login-membre` avec `{login,password}` (`src/services/auth.service.ts:36-49`) | Observé par le code et les endpoints ; PIN non exigé en mode réel |
| Login administration | BF-17 | `POST /api/auth/login-administration` (`AuthController.java:28-58`) | Endpoint exposé ; aucun token retourné |
| JWT / refresh | JWT + intercepteurs + refresh (`/tmp/opencode/output_15.txt:1759-1762`, `:1789-1790`, `:1970`) | `tokens: {access:"", refresh:""}` ; `refreshToken()` lève une erreur (`auth.service.ts:18-26`, `:70-77`) | Absent en pratique |
| Stockage utilisateur | Non précisé | `mutuelle_current_user` dans `localStorage`/AsyncStorage (`src/constants/config.ts:108-115`) | Persistance locale observable dans le navigateur |
| En-tête `Authorization` | Déclaré | Aucun header envoyé (`src/api/axiosInstance.ts:34-46`) | Cohérent avec `permitAll` |
| PIN 4 chiffres bcrypt | BF-10/19/23, `:1434-1436` | Gardes désactivées (`src/navigation/AppNavigator.tsx:19-27`) ; `PinContext` court-circuite en mode réel (`src/context/PinContext.tsx:63`) | Neutralisé ; hook résiduel stockerait le PIN en clair (`src/hooks/usePinCache.ts:26-35`) |
| RBAC serveur | Déclaré | Aucun filtre personnalisé identifié | Non fonctionnel |

### 3.7 Principales entités et relations

```mermaid
erDiagram
    MEMBRES ||--o{ POSTES : "occupe"
    MEMBRES ||--o{ VERSEMENTS : "effectue"
    MEMBRES ||--o{ SORTIES : "demande"
    MEMBRES ||--o{ PRETS : "emprunte"
    EXERCICES ||--o{ VERSEMENTS : "contient"
    EXERCICES ||--o{ SORTIES : "contient"
    EXERCICES ||--o{ PRETS : "contient"
    EXERCICES ||--o{ REMBOURSEMENTS : "contient"
    PRETS ||--o{ REMBOURSEMENTS : "rembourse"
    PARAMETRES_GENERAUX ||--o{ MEMBRES : "paramètre"
    PARAMETRES_AIDES ||--o{ SORTIES : "type d'aide"
```

| Entité | Rôle | Champs notables | Contrainte / relation |
|---|---|---|---|
| `membres` | Personne physique et état financier agrégé | `couriel`, `telephone`, `mot_de_passe`, `inscription_payee`, `solidarite_payee`, `dette_solidarite`, `dette_inscription`, `epargne`, `interet`, `dette`, `etat`, `compte_verifie` | Email unique ; CHECK sur dettes/épargne/état ; 18 colonnes |
| `postes` | Fonction administrative occupée par un membre | `intitule`, `login`, `mot_de_passe`, `membre_id` | 4 intitulés autorisés ; FK `RESTRICT` vers `membres` |
| `exercices` | Cycle annuel | `date_ouverture`, `date_fermeture`, `statut`, colonne générée `exercice_en_cours` | Un seul exercice `en cours` possible |
| `versements` | Opérations d’entrée d’argent | `montant`, `raison`, `statut`, `membre_id`, `exercice_id` | `statut` NOT NULL sans défaut ; raisons contrôlées |
| `sorties` | Retraits, prêts et aides | `montant`, `raison`, `statut`, `membre_id`, `exercice_id` | 7 statuts de workflow SG/trésorier |
| `prets` | Emprunts | `montant`, `montant_a_rembourser`, `date_echeance`, `statut`, `liste_creatiers` JSON | FK membre/exercice ; `liste_creatiers` NULL dans 37/37 prêts |
| `remboursements` | Demandes de remboursement | `montant`, `statut`, `pret_id`, `exercice_id` | Statuts `en_attente_tr`, `valide_tr` |
| `parametres_generaux` | Singleton de configuration | Montants inscription/solidarité, taux, pénalité, facteur, durée, caisses, paramètres renflouement | `singleton_guard = 1` |
| `parametres_aides` | Référentiel des types d’aide | `type_aide`, `montant` | 3 lignes réelles |
| `flyway_schema_history` | Historique des migrations | 20 lignes succès | Non métier |

### 3.8 API, contrôleurs, services et composants importants

Le backend expose les groupes d’endpoints suivants, confirmés par `/v3/api-docs` et par appels HTTP en lecture seule :

| Groupe | Endpoints principaux | Opérations |
|---|---|---|
| Auth | `/api/auth/login-membre`, `/api/auth/login-administration` | Connexion sans token |
| Membres | `/api/membres`, `/api/membres/{id}`, `/api/membres/{membreId}/eligible-pret`, `/eligible-aide`, `/prets`, `/sorties`, `/solde-total`, `/modifier-mot-de-passe` | GET, POST, PUT ; pas de DELETE |
| Postes | `/api/postes`, `/api/postes/{id}`, `/api/postes/occupant/{intitule}` | GET, PUT |
| Paramètres | `/api/parametres`, `/montant-inscription`, `/montant-solidarite` | GET, PUT |
| Aides | `/api/aides-parametres`, `/api/aides-parametres/{id}` | GET, POST, PUT, DELETE |
| Exercices | `/api/exercices`, `/en-cours`, `/ouvrir`, `/ouvrir-force`, `/cloturer` | GET, POST |
| Versements | `/api/versements`, `/en-attente`, `/membre/{membreId}`, `/epargne`, `/inscription`, `/solidarite`, `/{id}/accepter`, `/{id}/refuser` | GET, POST |
| Sorties | `/api/sorties`, `/en-attente-sg`, `/en-attente-tr`, `/demande-pret`, `/demande-retrait`, `/demande-aide`, `/{id}/accepter-sg`, `/accepter-tr`, `/confirmer-membre`, `/refuser-sg`, `/refuser-tr` | GET, POST |
| Prêts | `/api/prets`, `/{id}/remboursements`, `/{id}/appliquer-penalite`, `/verifier-echeances` | GET, POST |
| Remboursements | `/api/remboursements`, `/en-attente`, `/{id}/valider`, `/{id}/refuser` | GET, POST |
| Simulation | `/api/simulation/horloge`, `/api/events/stream` | GET, POST, DELETE |
| Divers | `/api/hello` | GET |

Endpoints déclarés dans l’ancien frontend mais absents du backend réel : `/api/sessions`, `/api/accounts/*`, `/api/context`, `/api/bilan/*`, `/api/renfoulements`, `/api/config/*`, `/api/notifications/push/token`, `/auth/refresh`, `/auth/logout`. Ils figurent encore dans `API_ENDPOINTS` (`src/constants/api.ts:14-98`) mais ne sont pas appelés par les services actifs.

Côté frontend, les composants et services structurants sont :

- `src/context/AppContext.tsx` : reconstitution du contexte applicatif ;
- `src/context/AuthContext.tsx` : utilisateur courant ;
- `src/api/axiosInstance.ts` : intercepteurs et gestion d’erreurs ;
- `src/adapters/webBackendData.ts` : mapping entités backend ↔ types frontend ;
- `src/navigation/AppNavigator.tsx`, `TabNavigator.tsx`, `AdminNavigator.tsx`, `MemberNavigator.tsx` ;
- `src/services/{auth,saving,solidarity,loan,assistance,session,renflouement,config,chatbot,pdfGenerator}.ts` ;
- `src/screens/admin/*` et `src/screens/member/*`.

### 3.9 Fonctionnalités non terminées ou laissées en développement

| Élément | Preuve | État |
|---|---|---|
| Écran mot de passe oublié | `src/screens/auth/ForgotPasswordScreen.tsx:1` contient uniquement `// TODO` | Non implémenté |
| Gestion des remboursements avancée | `src/screens/admin/RefundsManagementScreen.tsx:13` : « Page en développement » | Non monté dans la navigation |
| Écran comptes membres | `src/screens/admin/MemberAccountsScreen.tsx` présent mais non enregistré | Code mort / non accessible |
| Réouverture d’exercice | `src/components/StatusChangeModal.tsx:198-214` affiche « Fonctionnalité en construction » après 3 OTP simulés | Inachevé |
| Sessions | `src/services/session.service.ts:4-30` renvoie `[]` ou lève une erreur | Neutralisé |
| Module renflouement | `src/services/renflouement.service.ts:6-35`, `src/screens/admin/RenflouementScreen.tsx:21` | Neutralisé ; calcul backend simplifié à l’ouverture d’exercice seulement |
| Export PDF | `src/utils/pdfGenerator.ts:9-15` | Neutralisé |
| Email/PIN membre | `src/services/member.service.ts:173-186` | Neutralisé |
| Planifications automatiques | `src/context/AppContext.tsx:180-182` | Neutralisé |
| Notifications push | `src/services/pushNotifications.service.ts:10` renvoie `null` | Neutralisé |
| Tranches de plafond d’emprunt | `src/components/BorrowingCeilingIntervals.tsx:13-14`, `:43-52` | Affiche « Aucune tranche disponible » |

### 3.10 Document de référence retenu

**Référence principale : `output_15.pdf`.** C’est le seul document qui couple objectifs, acteurs, besoins numérotés BF-01→BF-24, règles métier révisées, modélisation, algorithmes 4.3.1→4.3.5, scénarios T01→T12, déploiement et annexe « Cahier de charge — Règles métier validées ». Les autres documents sont classés ainsi :

1. `AUDIT_WORKFLOWS_RAPPORT_AMIS.md` : matrice utile mais contient déjà des jugements d’implémentation.
2. `COMPTE_RENDU_TESTS_MUTUELLE.md` : utile pour dater les corrections et la décision « un seul backend ».
3. `GUIDE_TEST_APPLICATION.md` : antérieur aux corrections du 26/11/2026 08:40 ; à utiliser avec prudence.
4. `description.md`, `scenario_creation_membre.md`, `SERVICES_DOC.MD`, README : documentation de surface ou d’un autre backend.
5. `MUTUELLE_MOBILE_BACKEND_2025-main/readme.md` : contient des informations d’accès en clair non reproduites ; à écarter comme référence fonctionnelle.

---

## 4. Audit fonctionnel détaillé par module

### 4.1 Authentification et profil

| Critère | Analyse |
|---|---|
| Objectif | Permettre la connexion des membres et des agents administratifs, puis modifier le profil. |
| Acteurs | Membre, Président, Trésorier, Secrétaire Général, Commissaire aux comptes (rôles déclarés). |
| Opérations | Connexion membre, connexion administration, lecture du profil, modification mot de passe, mise à jour partielle du membre. Email/PIN neutralisés. |
| Données | `login`, `password`, `membres.couriel`, `membres.mot_de_passe`, `postes.intitule`, `postes.login`. |
| Règles identifiables | Bcrypt utilisé pour le stockage ; login membre cherche un membre, login administration cherche un poste puis son occupant. |
| Restrictions d’accès | Aucune côté backend ; côté frontend, `is_administrateur` sélectionne le navigateur et `isReadOnly` désactive certains boutons. |
| Limites | Aucun token, aucune session, aucun refresh, aucun PIN effectif, aucun contrôle de rôle serveur, CORS ouvert. |
| Statut | **Partiellement implémenté et fonctionnel sur la connexion seulement** ; sécurité déclarée absente. |

Preuves : `src/services/auth.service.ts:36-49`, `:70-83`, `:96-143` ; `src/api/axiosInstance.ts:34-46` ; `SecurityConfig.java:14-23`.

### 4.2 Tableau de bord administrateur

| Critère | Analyse |
|---|---|
| Objectif | Afficher la situation financière, les membres, l’exercice et les accès aux modules de gestion. |
| Acteurs | Administrateur, Président, Trésorier avec variante lecture seule. |
| Opérations | Consultation uniquement ; export PDF présent mais neutralisé. |
| Données | `/api/membres`, `/api/parametres`, `/api/exercices/en-cours`, `/api/aides-parametres`, `/api/prets`, `/api/versements`. |
| Règles | Caisse épargnes = somme des épargnes ; dette = somme des dettes ; exercice courant = `statut='en cours'`. |
| Restrictions | `isReadOnly` pour `PRESIDENT` et, sur inscriptions, `TRESORIER`. |
| Limites | `Nombre Total de Membres` peut afficher 0 avant chargement complet ; après rechargement, 60 membres et 19 186 064 FCFA sont affichés. La situation nette peut être négative car elle soustrait la dette totale de la trésorerie. Aucune session affichée : « Aucune session ». |
| Statut | **Fonctionnel après rechargement**, avec cohérence partielle et valeurs reconstruites côté client. |

Preuves : `src/screens/admin/AdminDashboardScreen.tsx:230-260` ; `src/services/dashboard.service.ts:1-120` ; observation CDP après `Page.reload`.

### 4.3 Membres et inscriptions

| Critère | Analyse |
|---|---|
| Objectif | Gérer le référentiel des membres et enregistrer l’inscription. |
| Opérations | `GET /api/membres`, `GET /api/membres/{id}`, `POST /api/membres`, `PUT /api/membres/{id}`, `POST /api/versements/inscription`. Aucun `DELETE /api/membres` exposé. |
| Règles | Email unique ; `inscription_payee` booléen ; `dette_inscription` ; montant issu de `/api/parametres` ; contrôle backend sur versement. |
| Données | Identité, contact, mot de passe haché, soldes agrégés, état. |
| Restrictions | Aucune côté backend. |
| Limites | Le rapport annonce une inscription soldée immédiatement ; le backend réel crée un versement dont le statut doit être accepté. Le frontend conserve un fallback `|| 150000` alors que la valeur réelle est 50 000 FCFA (`InscriptionsScreen.tsx`). Aucune suppression membre malgré BF-02. |
| Statut | **Partiellement implémenté** ; lecture/écriture réelles, mais suppression absente et sémantique d’inscription différente. |

### 4.4 Solidarité

| Critère | Analyse |
|---|---|
| Objectif | Enregistrer la contribution de solidarité, éventuellement en tranches, et suivre le fonds social. |
| Opérations | `POST /api/versements/solidarite`, `GET /api/versements?raison=solidarite`, lecture de `caisseSolidarites`. |
| Règles | Montant positif ; dette solidarité par membre ; statut de versement ; indépendance vis-à-vis des sessions dans le schéma réel. |
| Données | `membres.dette_solidarite`, `parametres_generaux.caisse_solidarites`, `versements.raison='solidarite'`. |
| Limites | Aucun versement réel dans la base : la caisse solidarités vaut 0 alors que 36 membres ont une dette > 0. Le suivi « montant payé » est déduit de `montant dû - dette`, pas d’un historique de versements. |
| Statut | **Partiellement implémenté** ; endpoint réel, mais absence de données transactionnelles et de preuve de paiement. |

### 4.5 Épargne et trésor

| Critère | Analyse |
|---|---|
| Objectif | Recevoir des dépôts, enregistrer des retraits et alimenter le trésor. |
| Opérations | `POST /api/versements/epargne`, `POST /api/sorties/demande-retrait`, `GET /api/versements`, `GET /api/sorties`. |
| Règles | Montant > 0 ; retrait ≤ épargne ; exercice en cours requis ; workflow SG puis trésorier puis confirmation membre côté backend. |
| Données | `membres.epargne`, `parametres_generaux.caisse_epargnes`, `versements`, `sorties`. |
| Restrictions | Aucune côté backend. |
| Limites | Aucun versement ni sortie dans la base réelle ; les montants affichés proviennent des champs agrégés injectés. Le frontend crée un retrait puis affiche « Retrait effectué ! » immédiatement, alors que le backend crée une demande en attente. |
| Statut | **Partiellement implémenté** ; mécanisme backend présent, chaîne frontend/back désynchronisée. |

### 4.6 Prêts

| Critère | Analyse |
|---|---|
| Objectif | Accorder un prêt à un membre éligible et suivre les montants dus. |
| Opérations | `GET /api/prets`, `GET /api/membres/{id}/eligible-pret`, `POST /api/sorties/demande-pret`, `GET /api/membres/{id}/prets`. |
| Règles backend | Éligibilité : inscription soldée, solidarité soldée ou dette nulle, pas d’emprunt en cours, plafond lié à l’épargne et au facteur, trésor suffisant ; création d’une `sortie` puis d’un `pret`. |
| Données | `prets.montant`, `montant_a_rembourser`, `date_echeance`, `statut`, `liste_creatiers`, `membres.dette`. |
| Restrictions | Aucune côté backend. |
| Limites | 37 prêts tous `non rembourse`, tous échus, avec `liste_creatiers` NULL ; 5 prêts datés de 2025 rattachés à l’exercice 2026. Les 3 % sont déduits à l’octroi et redistribués immédiatement, alors que le rapport prévoit une redistribution à la clôture de session. Le statut frontend est inféré d’une sous-chaîne « rembourse ». |
| Correction récente | L’ancien calcul soustrayait la dette agrégée du membre du montant d’un prêt individuel, produisant un montant négatif. Le code actuel calcule le reste à partir de `montant_total_a_rembourser`, soustrait les remboursements `valide_tr`, puis borne le résultat entre 0 et le total dû (`src/screens/admin/LoansScreen.tsx:192-206`). L’observation navigateur ne montre plus de montant négatif sur une fiche de prêt. **La correction est limitée à `LoansScreen`** : `RepaymentsScreen.tsx:338,391-392,980-981` soustrait toujours `borrowAmount` (dette agrégée) du montant du prêt et peut donc afficher un montant remboursé ou restant incohérent. |
| Statut | **Partiellement implémenté et partiellement fonctionnel** ; lecture réelle correcte, mais workflow complet et règles déclarées divergentes. |

### 4.7 Remboursements et pénalités

| Critère | Analyse |
|---|---|
| Objectif | Enregistrer un remboursement, le valider et appliquer une pénalité de retard. |
| Opérations | `POST /api/remboursements`, `GET /api/remboursements/en-attente`, `POST /api/remboursements/{id}/valider`, `/refuser`, `POST /api/prets/{id}/appliquer-penalite`, `POST /api/prets/verifier-echeances`. |
| Règles | Montant positif ; contrôle par rapport à la dette globale du membre ; validation trésorier distincte ; pénalité après échéance. |
| Données | `remboursements.montant`, `statut`, `pret_id`, `exercice_id`, `prets.date_echeance`, `parametres_generaux.montant_penalite_retard`. |
| Limites | Le backend valide contre la dette agrégée, pas contre le solde du prêt. L’UI affiche « Remboursement enregistré ! » dès la création, avant validation. Le refus écrit `refuse_tr` alors que le `CHECK` Flyway V10 n’autorise que `en_attente_tr` et `valide_tr` : échec probable en base réelle, non vérifié en écriture. Aucun remboursement réel n’existe dans la base. |
| Statut | **Partiellement implémenté** ; backend cohérent, frontend et modèle de validation à revoir. |

### 4.8 Assistances et aides

| Critère | Analyse |
|---|---|
| Objectif | Verser une aide à un membre éligible. |
| Opérations | `GET /api/aides-parametres`, `POST /api/sorties/demande-aide`, `GET /api/membres/{id}/eligible-aide`, lecture des sorties. |
| Règles | Type d’aide référencé ; éligibilité backend ; fonds social ; workflow SG/trésorier. |
| Données | 3 types d’aide réels : décès, maladie, mariage. Le rapport déclare aussi naissance/promotion. |
| Blocage réel | `AssistanceScreen.tsx:377-380` exige `currentSession`, mais `AppContext.tsx:74` force `currentSession: null`. Message : « Session active introuvable. Impossible de créer l’assistance. » Le handler convertit ensuite des UUID en nombre via `Number(...)`, incompatible avec les identifiants backend (`AssistanceScreen.tsx:408-413`). |
| Statut | **Implémenté côté backend mais non fonctionnel depuis le frontend**. |

### 4.9 Exercices

| Critère | Analyse |
|---|---|
| Objectif | Ouvrir et clôturer le cycle annuel. |
| Opérations | `GET /api/exercices`, `GET /api/exercices/en-cours`, `POST /api/exercices/ouvrir`, `/ouvrir-force`, `/cloturer`. |
| Règles | Un seul exercice en cours, garanti par une colonne générée et une contrainte d’unicité ; clôture bloquée si prêts en cours ; ouverture force disponible. |
| Données | 1 exercice `en cours`, ouvert le 1er janvier 2026, sans date de fermeture. |
| Limites | Aucun nom d’exercice en base : le frontend dérive le libellé de l’année. La réouverture est « en construction » dans l’UI. À l’ouverture, un calcul simplifié ajoute les renflouements inscription et solidarité aux dettes des membres actifs, sans endpoint ni table dédiés. |
| Statut | **Partiellement implémenté et fonctionnel pour la lecture et l’ouverture**. |

### 4.10 Sessions et agapè

| Critère | Analyse |
|---|---|
| Objectif déclaré | Périodes mensuelles d’un jour, agapè 45 000 FCFA prélevé sur la caisse inscription, intérêts accumulés puis redistribués. |
| Réel | Aucune table `sessions`, aucun endpoint `/api/sessions`, aucun service actif. `fetchSessions()` renvoie `[]` ; toutes les mutations lèvent une erreur. |
| Données | `currentSession: null`, `borrowingCeilingIntervals: []`, `agapeAmountPerMember` non fourni par l’adaptateur. |
| Statut | **Totalement absent du backend réel ; neutralisé côté frontend**. |

### 4.11 Renflouement

| Critère | Analyse |
|---|---|
| Objectif déclaré | Calculer en fin d’exercice la répartition équitable des sorties, arrondir à 25 FCFA, enregistrer les paiements et ventiler les caisses. |
| Réel | Aucun endpoint `/api/renfoulements`, aucune table dédiée, aucun enregistrement de paiement. Le service frontend retourne des listes vides et lève une erreur à la création ; l’écran affiche « Non disponible avec cette base réelle ». |
| Partie implémentée | `ExerciceService.ouvrirExercice()` calcule et ajoute automatiquement deux parts aux dettes des membres actifs : renflouement solidarité (`montantSolidarite × totalMembres − caisseSolidarites`, plancher 0) et renflouement inscription (`mensualite × nbMois + complément + forfait`). Répartition par membre actif avec arrondi `CEILING` à l’entité ; l’état des membres est recalculé ensuite en lot. |
| Écarts avec la règle déclarée | Calcul à l’**ouverture** et non à la clôture ; aucun arrondi à 25 FCFA, aucune transaction typée, aucun suivi de paiement, aucune ventilation dédiée. Le commentaire de la migration V16 affirme à tort qu’aucun renflouement n’est appliqué à l’ouverture. |
| Statut | **Partiellement implémenté** (calcul automatique simplifié) ; **module déclaré absent / neutralisé**. |

### 4.12 Bilans et export PDF

| Critère | Analyse |
|---|---|
| Objectif déclaré | Bilan global, par exercice et par session, export PDF. |
| Réel | Aucun endpoint `/api/bilan/*`. `generateFinancialPDF` affiche « Export indisponible » et retourne `false`. Le handler d’admin teste un retour qui ne peut jamais être vrai. |
| Statut | **Absent / neutralisé**. |

### 4.13 Paramètres globaux

| Critère | Analyse |
|---|---|
| Objectif | Configurer montants, taux, pénalité, durée, facteur, caisses. |
| Opérations | `GET /api/parametres`, `PUT /api/parametres`, `GET /api/parametres/montant-inscription`, `/montant-solidarite`. |
| Valeurs réelles | Inscription 50 000 ; solidarité 150 000 ; taux 3 % ; pénalité 15 000 ; facteur 5 ; durée max 3 mois ; caisse épargnes 19 186 064. |
| Limites | L’écran envoie des champs agapè et seuil de pénalité en sessions qui n’existent pas dans l’entité ; `config.service.ts` ne traduit que 5 champs réels et ignore ces deux champs. Le fallback frontend 150 000 pour l’inscription contredit la valeur réelle. |
| Statut | **Partiellement implémenté et fonctionnel pour les champs existants**. |

### 4.14 Chatbot

| Critère | Analyse |
|---|---|
| Objectif déclaré | Assistant contextuel avec proxy backend, clé Gemini jamais exposée côté client, contexte financier réel. |
| Réel | `@google/generative-ai` est instancié dans le frontend (`src/services/chatbot.service.ts:1-4`, `:371-391`) ; la clé est lue depuis `EXPO_PUBLIC_*` et une valeur codée en dur existe dans `eas.json` (valeur non reproduite). Aucun contrôleur proxy. |
| Contexte | Quelques champs réels sont combinés à une base de connaissances textuelle contenant des exemples chiffrés fixes. |
| Statut | **Partiellement implémenté mais non conforme à l’architecture déclarée** ; fonctionnement réel non vérifié faute de clé valide et d’appel contrôlé. |

### 4.15 Services transverses neutralisés

| Service | Comportement réel | Preuve |
|---|---|---|
| Email/PIN membre | Erreur « indisponible » | `src/services/member.service.ts:173-186` |
| Notification push | Retourne `null` | `src/services/pushNotifications.service.ts:10` |
| Planifications | Erreur « indisponible » | `src/context/AppContext.tsx:180-182` |
| Mot de passe oublié | `// TODO` | `src/screens/auth/ForgotPasswordScreen.tsx:1` |
| Réouverture exercice | « Fonctionnalité en construction » | `src/components/StatusChangeModal.tsx:198-214` |

---

## 5. Analyse approfondie des workflows

Les workflows ci-dessous sont reconstitués à partir du code réellement présent. Lorsqu’un processus est déclaré mais interrompu, l’étape d’arrêt est explicitement indiquée. Aucun workflow fictif n’a été ajouté pour masquer une lacune.

### W1 — Connexion d’un membre ou d’un agent administratif

1. **Nom** : Connexion membre / administration.
2. **Objectif** : obtenir un profil local permettant de sélectionner le bon navigateur.
3. **Acteur initiateur** : membre ou agent administratif.
4. **Acteurs secondaires** : aucun ; le backend agit comme fournisseur d’identité déclaré.
5. **Préconditions** : saisie d’un login et d’un mot de passe ; backend joignable.
6. **Étapes** : (1) saisie ; (2) `POST /api/auth/login-membre` ou `/login-administration` ; (3) backend compare le mot de passe haché ; (4) backend renvoie `{success,message,data}` sans token ; (5) frontend supprime les anciens jetons locaux ; (6) utilisateur persisté localement ; (7) `AppNavigator` choisit Admin/Member.
7. **Décisions** : endpoint choisi selon le type de compte ; `is_administrateur` détermine le navigateur ; PIN non exigé en mode réel.
8. **Données** : login, mot de passe, profil membre ou poste + occupant.
9. **Résultat attendu** : accès à l’interface correspondante.
10. **Erreurs / blocages** : 401 si identifiants incorrects ; aucun refresh possible ; logout purement local.
11. **Contrôles** : bcrypt côté backend ; aucune autorisation serveur ; aucun verrou de compte.
12. **Permissions** : aucune côté backend ; contrôle d’interface uniquement.

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant F as Frontend
    participant A as AuthController
    participant DB as Base réelle
    U->>F: login + mot de passe
    F->>A: POST /api/auth/login-*
    A->>DB: recherche membre ou poste
    DB-->>A: profil + hash
    A-->>F: {success, data} sans token
    F->>F: persistance locale utilisateur
    F->>F: choix du navigateur
```

**Interruption / limite** : le workflow s’achève fonctionnellement sur le plan de la navigation, mais s’arrête avant toute sécurité durable : pas de token, pas de session, pas de RBAC, pas de PIN. Le statut est donc **partiellement fonctionnel**.

---

### W2 — Chargement du tableau de bord administrateur

1. **Nom** : Affichage de la situation financière administrative.
2. **Objectif** : consolider membres, caisses, prêts, exercice et aides.
3. **Acteur initiateur** : administrateur / président / trésorier.
4. **Acteurs secondaires** : backend web.
5. **Préconditions** : utilisateur local présent ou écran administrateur ouvert.
6. **Étapes** : (1) montage de l’écran ; (2) appels parallèles vers `/api/membres`, `/api/parametres`, `/api/exercices/en-cours`, `/api/aides-parametres`, `/api/prets`, `/api/versements` ; (3) mapping via `webBackendData.ts` ; (4) calcul des statistiques ; (5) rendu des cartes.
7. **Décisions** : `isReadOnly` selon le rôle ; exercice courant ou non ; présence de session (toujours absente).
8. **Données** : membres mapped, paramètres, prêts, versements, exercice.
9. **Résultat attendu** : cartes cohérentes avec la base.
10. **Erreurs / blocages** : avant rechargement complet, certaines cartes peuvent afficher 0 ; toast « Problème de connexion » peut apparaître si une requête secondaire échoue. Après `Page.reload`, les valeurs réelles sont affichées.
11. **Contrôles** : agrégats sommés côté frontend ; aucune vérification serveur des droits.
12. **Permissions** : lecture seulement pour Président/Trésorier par convention UI.

**Observation runtime** : après rechargement, 60 membres et 19 186 064 FCFA de trésor sont affichés ; aucune session ; exercice 2026 en cours. Le workflow est **fonctionnel après stabilisation du chargement**, mais la situation nette négative traduit une dette réelle de 44 520 000 FCFA, pas une erreur de calcul.

---

### W3 — Création d’un membre et enregistrement de l’inscription

1. **Nom** : Création membre + inscription.
2. **Objectif** : ajouter un membre et enregistrer sa contribution d’inscription.
3. **Acteur initiateur** : interface administrative.
4. **Acteurs secondaires** : backend, table `membres`, table `versements`.
5. **Préconditions** : exercice en cours ; email non déjà utilisé ; montant d’inscription connu.
6. **Étapes** : (1) saisie du profil ; (2) `POST /api/membres` ; (3) backend hache le mot de passe et initialise les soldes ; (4) `POST /api/versements/inscription` ; (5) backend crée un versement avec statut d’attente ; (6) acceptation séparée via `/api/versements/{id}/accepter` ; (7) mise à jour de `inscription_payee` et de la caisse.
7. **Décisions** : inscription immédiate déclarée vs versement en attente réel ; anti-double-saisie déclaré non retrouvé comme contrôle explicite.
8. **Données** : identité, mot de passe haché, montant, statut de versement, caisse inscriptions.
9. **Résultat attendu** : membre actif et inscription soldée.
10. **Erreurs / blocages** : email dupliqué ; montant invalide ; absence de suppression membre ; fallback frontend 150 000 FCFA au lieu de 50 000 FCFA.
11. **Contrôles** : email unique en base, validation du versement, contraintes CHECK.
12. **Permissions** : aucune côté backend.

**Écart** : le rapport déclare une inscription soldée en une seule opération (`/tmp/opencode/output_15.txt:776-777`, `:445-449`) ; le backend réel utilise un versement dont l’acceptation est une étape distincte. Le workflow est **partiellement fonctionnel mais différent du référentiel**.

---

### W4 — Versement d’épargne, d’inscription ou de solidarité

1. **Nom** : Demande et acceptation d’un versement.
2. **Objectif** : créditer une caisse et réduire une dette.
3. **Acteur initiateur** : interface administrative.
4. **Acteurs secondaires** : secrétaire/trésorier selon les règles déclarées.
5. **Préconditions** : membre existant, exercice en cours, montant > 0.
6. **Étapes** : (1) choix du type ; (2) `POST /api/versements/{epargne|inscription|solidarite}` ; (3) backend crée `versements` avec statut ; (4) consultation de `/api/versements/en-attente` ; (5) `POST /api/versements/{id}/accepter` ou `/refuser` ; (6) backend met à jour caisse et dette ; (7) frontend invalide les caches React Query.
7. **Décisions** : raison du versement ; acceptation ou refus.
8. **Données** : `versements.montant`, `raison`, `statut`, caisses, dettes.
9. **Résultat attendu** : caisse mise à jour et dette réduite.
10. **Erreurs / blocages** : aucun versement réel dans la base ; les caisses affichées proviennent des champs agrégés ; `versements.statut` n’a pas de défaut DB.
11. **Contrôles** : montant positif, raison autorisée, statut autorisé par CHECK.
12. **Permissions** : aucune côté backend.

```mermaid
flowchart TD
    A[Saisie montant] --> B{Type}
    B -->|épargne| C[POST /api/versements/epargne]
    B -->|inscription| D[POST /api/versements/inscription]
    B -->|solidarité| E[POST /api/versements/solidarite]
    C --> F[versements en attente]
    D --> F
    E --> F
    F --> G[GET /api/versements/en-attente]
    G --> H{Décision}
    H -->|accepter| I[Mise à jour caisse + dette]
    H -->|refuser| J[Statut refusé]
```

**État** : workflow backend **implémenté** ; fonctionnement réel **non vérifié en écriture** car l’audit est lecture seule ; données de démonstration **absentes**.

---

### W5 — Retrait d’épargne

1. **Nom** : Retrait d’épargne avec validation.
2. **Objectif** : réduire l’épargne d’un membre après contrôle et validations.
3. **Acteur initiateur** : interface administrative / membre selon les documents.
4. **Acteurs secondaires** : Secrétaire Général, Trésorier, membre confirmant.
5. **Préconditions** : exercice en cours ; épargne suffisante ; montant > 0.
6. **Étapes backend** : (1) `POST /api/sorties/demande-retrait` ; (2) création d’une `sortie` au statut `en_attente_secretaire_general` ; (3) `/api/sorties/en-attente-sg` ; (4) `POST /api/sorties/{id}/accepter-sg` ; (5) `/api/sorties/en-attente-tr` ; (6) `POST /api/sorties/{id}/accepter-tr` ; (7) `POST /api/sorties/{id}/confirmer-membre` ; (8) débit de l’épargne et de la caisse.
7. **Décisions** : refus SG ou trésorier ; confirmation membre.
8. **Données** : `sorties`, `membres.epargne`, `parametres.caisse_epargnes`.
9. **Résultat attendu** : retrait validé et trésor mis à jour.
10. **Erreurs / blocages** : montant > épargne ; exercice absent ; le frontend affiche « Retrait effectué ! » immédiatement après la demande, avant validation.
11. **Contrôles** : montant positif, solde suffisant, statuts de workflow.
12. **Permissions** : déclarées par rôle, non appliquées côté backend.

**Interruption** : la chaîne backend existe, mais le frontend ne reflète pas l’état d’attente. Le workflow est **partiellement implémenté et désynchronisé**.

---

### W6 — Demande de prêt

1. **Nom** : Octroi d’un prêt.
2. **Objectif** : accorder un prêt éligible et alimenter les intérêts.
3. **Acteur initiateur** : interface administrative / membre demands selon les documents.
4. **Acteurs secondaires** : backend, SG, trésorier.
5. **Préconditions** : exercice en cours ; membre éligible ; trésor suffisant.
6. **Étapes** : (1) `GET /api/membres/{id}/eligible-pret` ; (2) affichage du plafond ; (3) `POST /api/sorties/demande-pret` ; (4) création d’une sortie puis d’un prêt ; (5) validations SG/TR ; (6) confirmation membre ; (7) déduction des 3 % et crédit du net perçu ; (8) mise à jour de `membres.dette` et de la caisse.
7. **Décisions** : éligibilité ; montant ≤ plafond ; trésor suffisant ; refus éventuel.
8. **Données** : `sorties`, `prets`, `membres.epargne`, `dette`, `interet`, caisses.
9. **Résultat attendu** : prêt enregistré et remboursable.
10. **Erreurs / blocages** : 37 prêts réels tous non remboursés et échus ; `liste_creatiers` vide ; redistribution des intérêts non rattachée à une session ; aucun contrôle de rôle.
11. **Contrôles** : éligibilité backend, plafond, montant, exercice.
12. **Permissions** : déclarées, non appliquées.

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    participant D as Base
    F->>B: GET /eligible-pret
    B->>D: lit membre + paramètres + prêts
    B-->>F: éligibilité + plafond
    F->>B: POST /api/sorties/demande-pret
    B->>D: crée sortie en attente
    B->>B: valide SG/TR puis confirme
    B->>D: crée pret, met à jour dette, intérêts, caisse
    B-->>F: réponse
```

**Interruption** : le workflow s’arrête fonctionnellement après l’octroi ; la redistribution à la clôture de session déclarée dans le rapport n’existe pas. Statut : **partiellement implémenté, fonctionnel pour la lecture et l’enregistrement de prêts existants**.

---

### W7 — Remboursement d’un prêt et pénalité

1. **Nom** : Remboursement et pénalité de retard.
2. **Objectif** : réduire la dette d’un membre et clôturer un prêt soldé.
3. **Acteur initiateur** : interface administrative.
4. **Acteurs secondaires** : trésorier validateur.
5. **Préconditions** : prêt en cours ; montant > 0.
6. **Étapes** : (1) `POST /api/remboursements` ; (2) backend contrôle la dette globale ; (3) création au statut `en_attente_tr` ; (4) `GET /api/remboursements/en-attente` ; (5) `POST /api/remboursements/{id}/valider` ; (6) mise à jour du prêt, de la dette et de la caisse ; (7) pénalité possible via `POST /api/prets/{id}/appliquer-penalite`.
7. **Décisions** : validation ou refus ; pénalité si échéance dépassée.
8. **Données** : `remboursements`, `prets`, `membres.dette`, `parametres.montant_penalite_retard`.
9. **Résultat attendu** : dette réduite, prêt soldé si solde nul.
10. **Erreurs / blocages** : validation par dette agrégée au lieu du solde du prêt ; UI annonce le succès avant validation ; 37 prêts échus et 0 remboursement réel.
11. **Contrôles** : montant positif, statut, échéance, horloge de simulation disponible.
12. **Permissions** : aucune côté backend.

```mermaid
flowchart LR
    A[POST /api/remboursements] --> B[statut en_attente_tr]
    B --> C{validation trésorier}
    C -->|valider| D[mise à jour dette + prêt]
    C -->|refuser| E[statut refusé]
    A --> F[UI affiche succès immédiat]
```

**Correction vérifiée dans `LoansScreen` uniquement** : le calcul du reste dû par prêt n’utilise plus la dette agrégée mais les remboursements dont la note indique `valide_tr`, avec bornage entre 0 et le total dû. Le montant négatif observé antérieurement n’apparaît plus dans l’observation navigateur sur cet écran. `RepaymentsScreen.tsx:338,391-392,980-981` conserve le calcul `montant du prêt − borrowAmount` et reste donc exposé au même défaut. Le workflow reste **partiellement implémenté** en raison de la validation prématurée annoncée par l’UI et du `CHECK` contradictoire sur `refuse_tr`.

---

### W8 — Assistance à un membre

1. **Nom** : Demande et versement d’une aide.
2. **Objectif** : verser une aide prévue au référentiel à un membre éligible.
3. **Acteur initiateur** : interface administrative.
4. **Acteurs secondaires** : backend, SG, trésorier.
5. **Préconditions** : exercice en cours ; type d’aide existant ; membre éligible ; fonds social suffisant.
6. **Étapes prévues par le backend** : (1) `GET /api/membres/{id}/eligible-aide` ; (2) `POST /api/sorties/demande-aide` ; (3) création d’une sortie ; (4) validations SG/TR ; (5) confirmed membre ; (6) débit du fonds social.
7. **Décisions** : éligibilité ; montant du type d’aide ; validations.
8. **Données** : `parametres_aides`, `sorties`, `caisse_solidarites`.
9. **Résultat attendu** : aide enregistrée et fonds social débité.
10. **Blocage réel** : `AssistanceScreen` exige une session active alors que le contexte force `currentSession: null` ; message « Session active introuvable… ». Ensuite, des UUID sont convertis en nombres.
11. **Contrôles** : backend présents, mais non atteints depuis l’écran actuel.
12. **Permissions** : déclarées par rôle, non appliquées.

```mermaid
flowchart TD
    A[Écran Assistance] --> B{currentSession ?}
    B -->|null| C[Erreur : session active introuvable]
    C --> D[Arrêt du workflow]
    B -->|présent| E[POST /api/sorties/demande-aide]
    E --> F[Validations SG/TR\nnon atteintes en pratique]
```

**Interruption précise** : étape 2 du frontend. Le backend est implémenté, mais le workflow utilisateur est **non fonctionnel**.

---

### W9 — Ouverture et clôture d’un exercice

1. **Nom** : Cycle de vie d’un exercice.
2. **Objectif** : ouvrir un nouvel exercice annuel et clôturer l’exercice courant.
3. **Acteur initiateur** : interface administrative.
4. **Acteurs secondaires** : backend, base des prêts.
5. **Préconditions** : aucun exercice en cours pour ouvrir ; aucun prêt non remboursé pour clôturer.
6. **Étapes** : (1) lecture `/api/exercices/en-cours` ; (2) `POST /api/exercices/ouvrir` ; (3) backend vérifie l’unicité ; (4) calcul simplifié des renflouements inscription/solidarité ajouté aux dettes des membres actifs ; (5) clôture via `POST /api/exercices/cloturer` ; (6) blocage si prêts en cours ; (7) mise à jour du statut et de la date de fermeture.
7. **Décisions** : ouverture normale ou forcée ; clôture autorisée ou bloquée.
8. **Données** : `exercices`, `prets`, `parametres_generaux`.
9. **Résultat attendu** : un seul exercice en cours.
10. **Erreurs / blocages** : exercice déjà ouvert ; prêts en cours ; réouverture « en construction » dans l’UI.
11. **Contrôles** : colonne générée + contrainte d’unicité, contrôle des prêts.
12. **Permissions** : aucune côté backend.

**État** : lecture et ouverture **fonctionnelles** ; clôture **implémentée mais non vérifiable en écriture** ; réouverture **inachevée**.

---

### W10 — Session et agapè

1. **Nom** : Création d’une session avec prélèvement d’agapè.
2. **Objectif déclaré** : créer une période d’un jour, prélever 45 000 FCFA sur la caisse inscription et accumuler les intérêts.
3. **Acteur initiateur** : Secrétaire Général selon le rapport.
4. **Acteurs secondaires** : backend, caisse inscription.
5. **Préconditions déclarées** : exercice en cours ; intitulé ; date de début.
6. **Étapes déclarées** : (1) saisie ; (2) validation de la période ; (3) création session ; (4) prélèvement agapè ; (5) transaction `AGAPE` ; (6) fin automatique à +24 h ; (7) redistribution des intérêts.
7. **Décisions** : session active ou planifiée ; validité vis-à-vis de l’exercice.
8. **Données déclarées** : `Session`, `Transaction`, caisses.
9. **Résultat attendu** : session active et agapè débité.
10. **Blocage réel** : aucune table, aucun endpoint, `fetchSessions()` renvoie `[]`, toutes les mutations lèvent une erreur. `SessionModal` construit encore un payload qui n’a aucune cible.
11. **Contrôles déclarés** : `isActive` unique ; présents uniquement dans le rapport.
12. **Permissions déclarées** : SG ; non appliquées.

**Interruption précise** : dès l’appel au service frontend. Le workflow est **totalement absent dans le socle réel**.

---

### W11 — Renflouement

1. **Nom** : Calcul et paiement du renflouement.
2. **Objectif déclaré** : répartir en fin d’exercice les sorties entre membres et enregistrer les paiements.
3. **Acteur initiateur** : Secrétaire Général.
4. **Acteurs secondaires** : membres, trésorier.
5. **Préconditions déclarées** : exercice proche de la clôture ; totaux sorties/agapès ; membres de référence.
6. **Étapes déclarées 4.3.1** : agrégation, membres de référence, montant unitaire arrondi à 25 FCFA, attribution à tous les membres actifs, transactions typées, simulation sans écriture.
7. **Étapes déclarées 4.3.2** : paiement, ventilation inscription/social, décrement dette, réévaluation statut.
8. **Données déclarées** : `Renfoulement`, `Transaction`, caisses, dettes.
9. **Résultat attendu** : membres en règle et caisses ajustées.
10. **Partie réellement exécutée** : à l’ouverture d’exercice, `ExerciceService` ajoute aux dettes des membres actifs les parts de renflouement inscription et solidarité calculées depuis les paramètres et les caisses. **Blocage réel** : aucun endpoint `/api/renfoulements`, aucune table, aucun paiement enregistré ; service frontend levé en erreur ; écran « Non disponible avec cette base réelle ».
11. **Contrôles déclarés** : arrondi à 25 FCFA, ventilation, transactionnalité ; non vérifiables côté backend (arrondi `CEILING` à l’entité uniquement).
12. **Permissions déclarées** : SG ; non appliquées.

**Interruption précise** : le calcul automatique s’exécute à l’ouverture ; le workflow déclaré (calcul à la clôture, arrondi 25 FCFA, enregistrement des paiements, ventilation dédiée) s’interrompt avant toute opération dédiée : aucun endpoint ni table. Statut : **partiellement implémenté** (calcul simplifié) et **module déclaré absent**.

---

### W12 — Bilan et export PDF

1. **Nom** : Consultation et export d’un bilan financier.
2. **Objectif déclaré** : bilan global, par exercice, par session, export PDF.
3. **Acteur initiateur** : administrateur.
4. **Acteurs secondaires** : backend de bilan déclaré.
5. **Préconditions déclarées** : exercice/session sélectionné.
6. **Étapes déclarées** : sélection, appel `/api/bilan/*`, agrégation, rendu, export.
7. **Décisions** : périmètre du bilan.
8. **Données** : transactions, caisses, exercices, sessions.
9. **Résultat attendu** : bilan lisible et PDF téléchargé.
10. **Blocage réel** : endpoints 404 ; `pdfGenerator` affiche « Export indisponible » et retourne `false` ; handler d’admin inatteignable.
11. **Contrôles** : aucun.
12. **Permissions** : déclarées, non appliquées.

**Interruption précise** : au niveau de la génération PDF, et même avant pour les endpoints de bilan. Statut : **absent**.

---

### W13 — Conversation avec le chatbot

1. **Nom** : Assistant IA contextuel.
2. **Objectif déclaré** : répondre aux questions financières avec contexte membre via proxy backend.
3. **Acteur initiateur** : membre ou administrateur.
4. **Acteurs secondaires** : service Gemini déclaré côté backend.
5. **Préconditions** : clé valide, contexte utilisateur disponible.
6. **Étapes réelles** : (1) ouverture de l’écran Chatbot ; (2) saisie ; (3) construction du prompt avec base de connaissances textuelle et champs réels ; (4) appel direct `@google/generative-ai` depuis le client ; (5) affichage de la réponse.
7. **Décisions** : rôle membre/admin ; présence de données de contexte.
8. **Données** : solde, dettes, emprunt, exemples chiffrés fixes.
9. **Résultat attendu** : réponse contextuelle.
10. **Erreurs / blocages** : clé côté client, valeur codée en dur dans `eas.json`, pas de proxy backend, pas de dégradation gracieuse vérifiée ; fonctionnement réel non vérifié sans clé valide.
11. **Contrôles** : aucun contrôle de sécurité serveur identifiable.
12. **Permissions** : aucune.

**Écart architectural** : le rapport affirme que la clé « n’est jamais exposée dans le code client » (`/tmp/opencode/output_15.txt:2175-2177`) ; le code réel fait l’inverse. Statut : **partiellement implémenté, non conforme et non vérifié en fonctionnement**.

---

## 6. Audit de la base de données et des échanges avec le backend

### 6.1 Mécanismes de connexion et d’accès

`spring.datasource.url` utilise `jdbc:mysql://${DB_HOST:localhost}:${DB_PORT:3306}/${DB_NAME:mutuelle_db}` avec utilisateur et mot de passe externalisés (`application.properties:7-11`, valeur du mot de passe non reproduite). Le backend réellement observé sur `:8080` utilise la base `mutuelle_db_reelle` par surcharge d’environnement. Hibernate est en `ddl-auto=validate` et Flyway est activé avec `clean-disabled=true` (`application.properties:12-30`). Aucune écriture n’a été effectuée pendant cet audit : les appels HTTP ont été limités aux verbes GET et aux lectures via `information_schema` / agrégats.

Le compte applicatif courant dispose de privileges étendus sur la base : la discipline de lecture seule observée pendant l’audit est une règle de conduite, pas une restriction imposée par le granting de la base. Ce point est un risque de sécurité important.

### 6.2 Schéma, tables et relations

Le schéma contient 10 tables : 9 tables métier et `flyway_schema_history`. Moteur InnoDB, charset `utf8mb4`, collation `utf8mb4_unicode_ci`. Aucune vue, trigger, routine ni événement.

| Table | Colonnes | Rôle principal | Contraintes notables |
|---|---:|---|---|
| `membres` | 18 | Référentiel et état financier agrégé | Email unique, 8 CHECK, booléens de paiement, dettes ≥ 0 |
| `postes` | 8 | Rôles administratifs | 4 intitulés autorisés, FK vers membre |
| `exercices` | 5 | Cycle annuel | Colonne générée garantissant un seul exercice en cours |
| `versements` | 8 | Entrées d’argent | `statut` NOT NULL sans défaut ; 3 CHECK |
| `sorties` | 7 | Prêts, retraits, aides | 7 statuts de workflow |
| `prets` | 11 | Emprunts | FK membre/exercice ; JSON `liste_creatiers` |
| `remboursements` | 6 | Remboursements | FK prêt/exercice ; 2 statuts |
| `parametres_generaux` | 15 | Singleton de configuration | `singleton_guard=1` |
| `parametres_aides` | 3 | Types d’aide | `montant > 0` |
| `flyway_schema_history` | 10 | Historique migrations | 20 lignes succès |

Relations :

- un membre peut avoir 0..N postes, versements, sorties et prêts ;
- un exercice contient 0..N versements, sorties, prêts et remboursements ;
- un prêt peut avoir 0..N remboursements ;
- toutes les FK sont `RESTRICT`/`NO ACTION`, aucune cascade destructive ;
- `exercice_id` est nullable sur quatre tables en DB (V13), alors que `Versement`, `Sortie`, `Pret` et `Remboursement` le déclarent `nullable=false` côté entités ; la contrainte d’unicité de l’exercice en cours existe en DB mais n’est pas mappée dans l’entité `Exercice` ;
- `liste_creatiers` est NULL pour 37 prêts sur 37.

### 6.3 Migrations Flyway V1→V20

| Version | Objectif | État constaté |
|---|---|---|
| V1 | schéma initial membres/postes/paramètres | Cohérent |
| V2 | mot de passe membres | Présent |
| V3 | statuts compte/inscription | Présents |
| V4 | versements + caisse inscriptions | Présents |
| V5 | solidarité et dettes | Présents |
| V6 | épargne et caisse épargnes | Présents |
| V7 | état membre | Présent |
| V8 | sorties et paramètres aides | Présents ; aucune table `aides` créée malgré l’intitulé |
| V9 | durée prêt et table `prets` | Présents |
| V10 | remboursements + dette | Présents |
| V11 | date remboursement prêt | Présente |
| V12 | exercices + unicité | Présent |
| V13 | `exercice_id` sur 4 tables | Présent, 9 FK |
| V14 | `liste_creatiers` JSON | Présente |
| V15 | paramètres renflouement | Présents avec valeurs par défaut |
| V16 | 59 membres, exercice 2026, 4 postes, dettes importées | Compatible avec 60 membres finaux |
| V17 | épargnes importées | Écrasées ensuite par V19/V20 |
| V18 | 1 membre supplémentaire | 60 membres au total |
| V19 | intérêts, 37 prêts, dettes | Cohérent avec 37 prêts |
| V20 | correction intérêts cumulés et caisse | Caisse épargnes cohérente avec somme des épargnes |

`flyway_schema_history` contient 20 lignes contiguës, toutes `success=1`, exécutées le 25/11/2026. Les checksums locaux recalculés correspondent aux checksums stockés. Aucune migration n’a été lancée pendant cet audit.

### 6.4 Comptages et agrégats réels

| Table | Lignes |
|---|---:|
| `membres` | 60 |
| `postes` | 4 |
| `exercices` | 1 |
| `parametres_generaux` | 1 |
| `parametres_aides` | 3 |
| `prets` | 37 |
| `versements` | 0 |
| `sorties` | 0 |
| `remboursements` | 0 |
| `flyway_schema_history` | 20 |

| Agrégat | Valeur |
|---|---:|
| Caisse épargnes | 19 186 064 FCFA |
| Somme des épargnes membres | 19 186 064 FCFA |
| Dette totale membres | 44 520 000 FCFA |
| Somme des prêts / à rembourser | 44 520 000 FCFA |
| Dette solidarité agrégée | 6 632 500 FCFA |
| Caisse inscriptions | 0 FCFA |
| Caisse solidarités | 0 FCFA |
| Membres `inscription_payee=1` | 60 |
| Membres `solidarite_payee=1` | 24 |
| Membres avec dette solidarité > 0 | 36 |
| Membres avec dette globale > 0 | 13 |
| Membres avec `compte_verifie=1` | 0 |
| Prêts `non rembourse` | 37 |
| Prêts échus à la date DB courante | 37 |
| Prêts avec `liste_creatiers` renseigné | 0 |
| Prêts 2025 rattachés à l’exercice 2026 | 5 |

### 6.5 Opérations de lecture et d’écriture par module

| Module | Lectures réelles | Écritures backend prévues | Écritures observées pendant l’audit |
|---|---|---|---|
| Auth | `/api/membres`, `/api/postes` via contrôleur | Aucune écriture de token/session | Aucune |
| Dashboard | membres, paramètres, exercice, aides, prêts, versements | Aucune | Aucune |
| Membres | `/api/membres`, `/{id}` | POST, PUT | Aucune |
| Inscriptions | paramètres, versements | POST versement + acceptation | Aucune |
| Solidarité | versements, paramètres | POST versement | Aucune |
| Épargne | versements, sorties, membres | POST versement, POST sortie | Aucune |
| Prêts | prêts, éligibilité, membres | POST sortie, création prêt, pénalité | Aucune |
| Remboursements | remboursements, prêts | POST création, validation, refus | Aucune |
| Assistances | aides, sorties, éligibilité | POST demande-aide, validations | Aucune |
| Exercices | exercices | POST ouvrir, clôturer | Aucune |
| Paramètres | paramètres | PUT | Aucune |
| Chatbot | aucun endpoint backend | Aucune | Aucune |

La lecture seule est donc respectée : les opérations d’écriture listées sont celles du code, pas des actions réalisées.

### 6.6 Cohérence frontend / backend / base

| Vérification | Résultat |
|---|---|
| `USE_REAL_WEB_BACKEND` et endpoints actifs | Cohérents avec les endpoints exposés |
| Noms de champs frontend vs backend | Adaptateur `webBackendData.ts` nécessaire et présent |
| Valeurs monétaires | Cohérentes pour les champs réels, sauf fallbacks frontend divergents |
| `currentSession` | Forcé à `null` alors que le rapport en dépend fortement |
| Comptes membres | Reconstruits côté client depuis `membres`, pas depuis `/api/accounts/*` |
| Transactions | `sessionId: null`, direction imposée par le type de table |
| Historique membre | Intérêt codé en dur à 3 % du patrimoine (`MemberHistoryScreen.tsx:796-823`) |
| Configurations | Deux champs envoyés par l’UI n’existent pas dans le backend |
| Assistance | Front bloqué par une session absente du backend |
| Prêts | Correction du montant négatif effective dans `LoansScreen` seulement ; `RepaymentsScreen` non corrigé ; validation backend sur dette agrégée toujours présente |

### 6.7 Données statiques, fictives ou simulées

| Élément | Constat |
|---|---|
| Mode mock global | Désactivé (`IS_MOCK_MODE = false`) |
| Ancien backend | Contient un `members.json` et une configuration distincte, mais n’est pas appelé |
| Données importées | V16–V20 injectent des membres, épargnes, intérêts et prêts dans la base réelle |
| Traçabilité | Aucune ligne dans `versements`, `sorties`, `remboursements` malgré les montants injectés |
| Chatbot | Base de connaissances textuelle avec exemples chiffrés fixes |
| Planifications | Neutralisées |
| Notifications | Neutralisées |
| PIN | Neutralisé ; hook résiduel stockerait le PIN en clair si utilisé |
| Sessions/renflouement | Données vides et erreurs « indisponible » ; dettes de renflouement recalculées automatiquement à l’ouverture d’exercice sans table dédiée |

### 6.8 Validation, intégrité, sécurité et gestion des erreurs

1. **Contraintes positives** : CHECK sur dettes/épargne/état, unicité email, unicité exercice en cours, `ddl-auto=validate`, montants en `DECIMAL`, `BigDecimal` côté backend. Le `CHECK` V10 sur `remboursements.statut` contredit toutefois l’écriture de `refuse_tr` par `RemboursementService`.
2. **Contraintes absentes** : pas de CHECK sur taux, pénalité, facteur, durée, montants de renflouement, `date_echeance > date_pret` ; pas d’unicité empêchant des doublons d’activité.
3. **Défauts divergents** : entités JPA avec `etat='a jour'` et `detteSolidarite=0` alors que la DB utilise `non a jour` et 150 000 ; `exercice_id` nullable en DB mais `nullable=false` dans quatre entités ; contrainte d’unicité de l’exercice non mappée.
4. **Erreurs frontend** : intercepteur Axios sanitisant les messages, toast unique, 5xx journalisés en console ; 401 géré comme identifiants incorrects sur login.
5. **Erreurs backend** : `IllegalArgumentException`/`IllegalStateException` pour les règles métier ; aucun `@ControllerAdvice`/`@ExceptionHandler` trouvé : réponses hétérogènes (texte brut, `LoginResponse`, `EligibilityResponse`, corps vide) ; statuts 404/405 observés sur les endpoints absents.
6. **Sécurité** : `permitAll`, CSRF désactivé, CORS `*`, aucun token, aucun rate limiting identifiable, emails écrits dans des logs applicatifs selon le code inspecté ; `PasswordService` accepte une comparaison en texte brut pour les valeurs non bcrypt et la création d’un membre journalise un mot de passe initial codé en dur (valeur non reproduite).
7. **Horloge** : endpoints `/api/simulation/horloge` permettent de définir/réinitialiser l’horloge utilisée par certaines règles ; cela peut être utile aux tests mais est exposé sans contrôle d’accès.
8. **Tests** : 16 `@Test` sont déclarés dans `ApiApplicationTests`, non exécutés pendant cet audit ; la configuration de test utilise H2 avec Flyway désactivé et `ddl-auto=create-drop`, donc les `CHECK`, FK et contraintes générées ne sont pas exercés.
9. **Contrat d’API** : 61 opérations documentées dans `/v3/api-docs` ; les endpoints de validation des sorties (`accepter-sg`, `accepter-tr`, `confirmer-membre`, etc.) existent côté backend, mais aucun appel n’a été trouvé dans les fichiers frontend consultés.

---

## 7. Bilan des manquements par rapport au rapport de référence

### 7.1 Catégories appliquées

| Catégorie | Définition |
|---|---|
| A — Fonctionnalité totalement absente | Aucune implémentation réelle correspondante |
| B — Partiellement implémentée | Une partie de la chaîne existe |
| C — Implémentée mais non fonctionnelle | Le code existe mais l’utilisateur ne peut pas aboutir |
| D — Fonctionnelle mais différente | Le comportement réel diffère de la spécification déclarée |
| E — Déclarée et effectivement opérationnelle | Conforme sur le plan fonctionnel, avec preuve |
| F — Impossible à vérifier | Authentification manuelle, secret, environnement de production ou écriture interdite |

### 7.2 Matrice BF-01 → BF-24

| Besoin | Déclaration courte | Catégorie | Constat et impact |
|---|---|---|---|
| BF-01 | Auth SG sécurisée | B | Login réel sans token/RBAC ; impact sécurité majeur |
| BF-02 | CRUD membre | B | GET/POST/PUT réels ; DELETE absent ; impact sur la gestion des comptes |
| BF-03 | Inscription soldée en une opération | D | Versement en attente ; impact sur la règle « sans tranche » |
| BF-04 | Solidarité en tranches | B | Endpoint réel, mais 0 versement historisé ; impact sur preuve de paiement |
| BF-05 | Créer une session | A | Aucune table/endpoint ; impact sur agapè et intérêts |
| BF-06 | Créer/clôturer exercice | B | Endpoints réels ; clôture non vérifiée en écriture ; report non démontré |
| BF-07 | Emprunt 97 % après éligibilité | B/D | Prêt réel, mais redistribution à la session absente ; impact sur règle financière |
| BF-08 | Remboursement partiel/total | B | Création backend + validation distincte ; UI succès prématuré |
| BF-09 | Pénalité après 3 mois | B | Endpoint réel ; unité mois/sessions ambiguë dans le rapport |
| BF-10 | Modifier email/mot de passe/PIN | B | Mot de passe réel ; email/PIN neutralisés |
| BF-11 | Paiement renflouement | A | Calcul simplifié automatique à l’ouverture ; aucun paiement enregistrable ; impact majeur sur la clôture |
| BF-12 | Assistance éligible | C | Backend présent mais front bloqué par session nulle |
| BF-13 | Dépôt/retrait épargne | B | Backend présent ; désynchronisation UI sur retrait |
| BF-14 | Bilan global/exercice/session | A | Aucun endpoint bilan ; export neutralisé |
| BF-15 | Paramètres globaux | B | Champs réels partiels ; agapè/seuil ignorés |
| BF-16 | Assistant IA | B/D | Client direct au lieu du proxy ; clé côté client |
| BF-17 | Auth Président/Trésorier | B | Login administration réel, sans sécurité déclarée |
| BF-18 | Dashboard lecture seule | B/D | UI seulement, pas de contrôle serveur |
| BF-19 | Membre auth + PIN | B | Login réel ; PIN désactivé |
| BF-20 | Solde épargne + historique | B | Agrégats réels ; historique vide |
| BF-21 | États des dettes | B | Dette globale et solidarité ; parts de renflouement ajoutées à l’ouverture, module de paiement absent |
| BF-22 | Historique transactions | B | Mapping depuis tables vides ; reconstruction partielle |
| BF-23 | Modifier profil membre | B | Identique BF-10 |
| BF-24 | Assistant IA membre | B/D | Identique BF-16 |

### 7.3 Règles 4.3.1 → 4.3.5

| Règle | Déclaration | Réalité | Catégorie |
|---|---|---|---|
| 4.3.1 `calculateAndAssignRenfoulementForExercice()` | Calcul fin d’exercice, arrondi 25 FCFA, transactions typées | Calcul simplifié à l’ouverture, ajouté aux dettes ; aucun endpoint/table, pas d’arrondi 25 FCFA ni de transactions typées | A |
| 4.3.2 Paiement renflouement et ventilation | Transactions parent/enfants, décrement dette | Aucun paiement enregistrable ; module frontend neutralisé | A |
| 4.3.3 Intérêts par session et redistribution | Accumulation puis redistribution à clôture session | Intérêts déduits à l’octroi du prêt ; pas de session | D |
| 4.3.4 (règle de statut déduite du rapport) | En règle / insolvable / inactif | `etat` calculé sur `dette_solidarite` avec seuil 250 000 ; cohérent avec les données | B |
| 4.3.5 Chatbot proxy Gemini | Clé côté backend, contexte financier | Clé côté client, proxy absent | D |

### 7.4 Scénarios T01 → T12

Le rapport présente 12 scénarios (`/tmp/opencode/output_15.txt:2260-2317`) et affirme 42 scénarios + couverture 100 % (`:2712-2713`). Les constats sont :

| Scénario | Objet déclaré | Constat d’audit |
|---|---|---|
| T01 | Connexion SG | Partiel : login sans token |
| T02 | Création membre | Partiel : POST réel, suppression absente |
| T03 | Inscription | Différent : versement en attente |
| T04 | Solidarité | Partiel : endpoint réel, historique vide |
| T05 | Session/intérêts | Absent : sessions inexistantes |
| T06 | Solidarité > 6 mois | Le rapport lui-même marque « echec » ; ambiguïté mois/sessions |
| T07 | Emprunt | Partiel : prêts réels, redistribution absente |
| T08 | Remboursement | Partiel : validation distincte, UI prématurée |
| T09 | Rôles/lecture seule | Partiel : UI seulement |
| T10 | Renflouement | Absent |
| T11 | Exercice | Partiel : endpoints réels, clôture non vérifiée |
| T12 | Assistant IA | Partiel/différent : client direct, non vérifié |

Aucun journal d’exécution de ces scénarios, aucun test Mockito/Testcontainers correspondant et aucun script de génération des 58 membres synthétiques annoncés n’a été identifié dans le dossier.

### 7.5 Contradictions internes du rapport

| Contradiction | Citations | Impact sur le futur cahier des charges |
|---|---|---|
| Renflouement « après chaque sortie » vs « fin d’exercice » | `:116-117` vs `:479-481`, `:2840-2841` | Arbitrer la règle officielle |
| Django vs Spring Boot pour la version 2 | `:537-543` vs `:322-324`, `:2201-2202` | Clarifier l’historique technologique |
| 12 scénarios vs 42 scénarios / 100 % | `:2260-2317` vs `:2712-2713` | Ne pas reprendre la couverture annoncée comme preuve |
| Inscription soldée vs workflow de paiement | `:445-449`, `:2835-2836` vs `:776-777`, `:957-983` | Choisir un modèle unique |
| Solvable après inscription vs solidarité + renflouement | `:1870-1871` vs `:526`, `:1244-1246` | Clarifier la machine à états |
| Session mensuelle vs +24 h | `:411-414` vs `:1045-1047`, `:1531-1534` | Définir la durée et la récurrence |
| Pénalité 3 mois / 3 sessions / >3 sessions | `:476-477`, `:2281-2283`, `:2109-2112` | Harmoniser l’unité et le seuil |
| Déploiement « en cours » vs « effectif » | `:576-577`, `:2513-2549`, `:2715-2716` | Vérifier l’état réel avant planification |
| Notification automatique vs push non connecté | `:2128-2130` vs `:2615-2618` | Choisir le canal de notification |
| Proxy Gemini vs clé côté client (conflit avec le code) | `:2175-2177` | Correction de sécurité indispensable |

### 7.6 Synthèse des impacts

1. Les écarts de sécurité sont les plus critiques : toute opération est exposée sans authentification effective.
2. Les écarts de périmètre (sessions, renflouement, bilans) rendent le rapport inutilisable tel quel comme cahier des charges.
3. Les écarts de données (0 transaction) empêchent la vérification des règles financières à partir de l’historique.
4. Les écarts d’interface (assistance bloquée, retrait annoncé trop tôt, paramètres ignorés) dégradent la confiance utilisateur.
5. Les contradictions documentaires doivent être arbitrées avant toute rédaction du nouveau cahier des charges.

---

## 8. Analyse des comptes fictifs et des données de démonstration

### 8.1 Ce qui est réellement constaté

| Élément | Constat |
|---|---|
| Base réelle | 60 membres aux profils variés, 4 postes, 37 prêts ; aucun motif générique `test`, `demo`, `example`, `fictif`, `mock`, `sample`, `xxx`, `toto` détecté dans les emails ou noms |
| Téléphones | Longueur uniforme à 9 caractères, 4 préfixes à 2 chiffres ; aucun préfixe générique détecté |
| Mots de passe | 60 hachages bcrypt pour les membres, 4 pour les postes ; **un seul hash distinct dans chaque groupe** ; valeur non reproduite |
| Vérification compte | `compte_verifie = 0` pour 60 membres sur 60 |
| Photos | Aucune photo renseignée |
| Origine des données | Commentaires des migrations V16–V20 indiquant un import de tableur ; dates de création toutes identiques (horodatage de seed) |
| Ancien backend | Contient un `members.json` et une configuration distincte, non utilisée par le frontend actuel |
| Données de démonstration du rapport | 58 membres synthétiques, 12 emprunts, 3 exercices annoncés ; aucun script correspondant identifié dans le dossier |

### 8.2 Utilisation et risques

1. Les profils présents ne sont pas des comptes fictifs génériques identifiables : ce sont des données importées présentées comme réelles.
2. Le hash partagé constitue toutefois une forme de compte de démonstration déguisé : tous les membres et tous les postes partagent un même secret connu, documenté en clair dans un commentaire de migration (valeur non reproduite).
3. `PasswordService` contient encore une comparaison en clair pour les mots de passe non bcrypt ; aucun cas de ce type n’existe dans la base actuelle, mais le risque demeure si une valeur est importée autrement. La création d’un membre journalise par ailleurs un mot de passe initial codé en dur en clair (valeur non reproduite).
4. L’ancien backend et sa sauvegarde peuvent créer une confusion : ils reposent sur une autre base, un autre modèle de données et des secrets en clair dans un README (non reproduits).
5. Aucun compte n’a été supprimé, modifié ou désactivé pendant cet audit.

### 8.3 Recommandation argumentée

| Action | Recommandation | Justification |
|---|---|---|
| Maintenir les 60 comptes réels | Oui, provisoirement | Ce sont les seules données de production présentes ; aucune preuve qu’ils soient fictifs |
| Supprimer les comptes | Non, sans validation propriétaire | Risque de perte définitive de données réelles ; interdiction explicite dans le périmètre d’audit |
| Hash partagé | Remplacer avant toute mise en production | Risque critique : une seule valeur connue donne accès à tous les comptes si l’authentification est sécurisée |
| Comptes de test | Créer dans une base isolée, jamais dans `mutuelle_db_reelle` | Séparationentre démonstration et données réelles |
| Ancien backend / sauvegarde | Isoler et étiqueter clairement comme historique | Évite confusion et exposition de secrets |
| `compte_verifie` | Définir une procédure de vérification avant production | 0/60 comptes vérifiés |

---

## 9. Perspectives d’amélioration

Les propositions sont classées de la plus pertinente et réalisable à la moins prioritaire. Chaque ligne est justifiée par un constat d’audit.

| # | Proposition | Pertinence fonctionnelle | Faisabilité technique | Effort estimé | Impact attendu | Priorité | Justification d’audit |
|---:|---|---|---|---|---|---|---|
| 1 | Sécuriser l’API : JWT ou sessions serveur, RBAC réel par poste, HTTPS, CORS restrictif, CSRF adapté | Critique | Élevée | M | critique | **P0** | `permitAll`, CORS `*`, aucun token, aucune autorisation ; `PasswordService` accepte le texte brut et le mot de passe initial est journalisé |
| 2 | Établir un contrat unique frontend/backend et supprimer les endpoints legacy morts | Critique | Élevée | M | fort | **P0** | `API_ENDPOINTS` contient 9 chemins inexistants ; services actifs utilisent `WEB_ENDPOINTS` |
| 3 | Restaurer la traçabilité transactionnelle avant toute nouvelle règle financière | Critique | Moyenne | L | critique | **P0** | 0 versement, 0 sortie, 0 remboursement malgré 19,2 M épargne et 44,5 M prêts |
| 4 | Corriger le workflow assistance : supprimer la garde session ou implémenter les sessions ; corriger `Number(UUID)` | Critique | Élevée | S | fort | **P0** | Blocage à `AssistanceScreen.tsx:377-380`, conversions UUID à `:408-413` |
| 5 | Aligner l’inscription et les versements : une seule règle, un seul statut, anti-double-saisie backend | Forte | Élevée | M | fort | **P1** | Rapport « soldée immédiatement » vs versement en attente |
| 6 | Corriger le workflow de remboursement : validation par prêt, statut réel et refus compatible avec la base | Forte | Élevée | M | fort | **P1** | Backend valide sur dette globale ; UI annonce succès avant `valide_tr` ; `refuse_tr` contradictoire avec le `CHECK` V10 ; `RepaymentsScreen` non corrigé |
| 7 | Décider du sort des sessions/agapè : implémenter ou retirer formellement du périmètre | Forte | Moyenne | L | fort | **P1** | Absentes du schéma ; bloquent assistance et redistribution |
| 8 | Compléter le renflouement déclaré ou retirer les règles 4.3.1/4.3.2 du cahier des charges | Forte | Moyenne | L | fort | **P1** | Seul un calcul simplifié à l’ouverture existe ; aucun endpoint, table, arrondi 25 FCFA ni suivi de paiement |
| 9 | Créer les bilans et l’export PDF côté backend | Forte | Élevée | M | moyen | **P1** | `/api/bilan/*` 404 ; `pdfGenerator` neutralisé |
| 10 | Harmoniser les paramètres : ajouter les colonnes réelles ou supprimer les champs fictifs de l’UI | Moyenne | Élevée | S | moyen | **P1** | Agapè et seuil de sessions envoyés puis ignorés |
| 11 | Déplacer la clé Gemini derrière un proxy backend | Forte | Élevée | S | fort | **P1** | Clé lue côté client et codée dans `eas.json` |
| 12 | Remplacer le hash partagé et vérifier les comptes | Critique | Élevée | S | critique | **P1** | Hash unique partagé ; `compte_verifie=0` pour 60/60 |
| 13 | Corriger la reconstruction du contexte côté frontend | Moyenne | Élevée | M | moyen | **P2** | Valeurs neutres et fallbacks divergents |
| 14 | Exécuter et renforcer les tests automatisés sur les règles métier et les contraintes DB | Forte | Moyenne | L | fort | **P2** | 16 `@Test` déclarés mais non exécutés ; H2 sans Flyway, `CHECK`/FK non exercés ; aucun script `test` frontend |
| 15 | Clarifier et corriger l’historique membre | Moyenne | Élevée | S | moyen | **P2** | Intérêt codé en dur à 3 % ; obligations non soustraites |
| 16 | Documenter les statuts, machines à états et contraintes réelles | Moyenne | Élevée | S | moyen | **P2** | Statuts backend/frontend divergents ; `exercice_id` nullable en DB mais obligatoire dans les entités ; unicité exercice non mappée |
| 17 | Neutraliser ou implémenter explicitement PIN, push et planifications | Moyenne | Élevée | M | moyen | **P2** | Services neutralisés mais écrans encore accessibles |
| 18 | Contrôler la simulation d’horloge et les endpoints de diagnostic | Moyenne | Élevée | S | fort | **P2** | `/api/simulation/horloge` exposé sans contrôle |
| 19 | Améliorer la robustesse du tableau de bord au chargement | Moyenne | Élevée | S | moyen | **P2** | Valeurs 0 observées avant rechargement complet |
| 20 | Internationalisation, Mobile Money, IA prédictive, interface web | Faible à moyen | Moyenne | XL | variable | **P3** | Déclarés comme perspectives dans le rapport, non présents ; à traiter après socle |

Effort : S = quelques jours, M = quelques semaines, L = un à deux mois, XL = au-delà d’un trimestre. Ces estimations sont indicatives et fondées sur la complexité observée, pas sur une planification de chantier.

---

## 10. Analyse comparative finale : déclaré, implémenté, fonctionnel

Légende : **Oui**, **Partiellement**, **Non**, **Non vérifié**.

| Fonctionnalité | Déclarée dans le rapport | Implémentée dans le code | Fonctionnelle en pratique | Écart ou observation |
|---|---|---|---|---|
| Authentification sécurisée JWT/RBAC | Oui | Partiellement | Partiellement | Login fonctionnel ; aucun token, aucun rôle serveur |
| CRUD membre complet | Oui | Partiellement | Partiellement | Pas de DELETE exposé |
| Inscription soldée immédiatement | Oui | Partiellement | Partiellement | Versement créé puis accepté séparément |
| Solidarité en tranches | Oui | Partiellement | Non vérifié | Endpoint réel ; 0 versement historisé |
| Sessions et agapè | Oui | Non | Non | Aucune table/endpoint ; service neutralisé |
| Exercice ouverture/clôture | Oui | Partiellement | Partiellement | Lecture/ouverture réelles ; clôture non vérifiée en écriture |
| Prêt 97 % avec éligibilité | Oui | Partiellement | Partiellement | Prêts réels ; redistribution 3 % différente |
| Remboursement partiel/total | Oui | Partiellement | Partiellement | Création réelle ; validation distincte non reflétée dans l’UI |
| Refus d’un remboursement | Oui | Partiellement | Non vérifié | Déclaré implicitement par le workflow ; écrit `refuse_tr`, contraire au `CHECK` V10 ; aucune écriture pendant l’audit |
| Pénalité après retard | Oui | Partiellement | Non vérifié | Endpoint réel ; aucune écriture pendant l’audit |
| Modification email/PIN | Oui | Partiellement | Non | Neutralisé en mode backend réel |
| Renflouement 4.3.1 / 4.3.2 | Oui | Partiellement | Partiellement | Calcul simplifié à l’ouverture d’exercice ; module déclaré absent (aucun endpoint, table, arrondi 25 FCFA, paiement) |
| Assistance éligible | Oui | Partiellement | Non | Front bloqué par session nulle |
| Dépôt/retrait épargne | Oui | Partiellement | Partiellement | Backend présent ; UI retrait prématurée |
| Bilan global/exercice/session | Oui | Non | Non | Aucun endpoint ; export neutralisé |
| Paramètres globaux | Oui | Partiellement | Partiellement | Champs agapè/seuil ignorés |
| Chatbot proxy Gemini | Oui | Partiellement | Non vérifié | Client direct ; clé côté client |
| Dashboard admin lecture seule | Oui | Partiellement | Partiellement | Contrôle UI uniquement |
| Dashboard membre | Oui | Partiellement | Partiellement | Agrégats réels ; historique vide |
| Historique transactions | Oui | Partiellement | Non | Tables de transactions vides |
| Assistant IA membre | Oui | Partiellement | Non vérifié | Identique au chatbot admin |
| PostgreSQL / JWT / HTTPS | Oui | Non | Non | MySQL local, `permitAll`, trafic clair |
| Notifications push métier | Partiellement | Non | Non | Infrastructure frontend neutralisée |
| Déploiement production EAS/Nginx | Oui | Non vérifié | Non vérifié | Aucune preuve de déploiement dans le dossier |
| Tests Mockito/Testcontainers | Oui | Non | Non | Aucun test métier identifié |
| Correction montant prêt négatif | Non | Partiellement | Partiellement | Non déclaré dans le rapport ; corrigé dans `LoansScreen` ; `RepaymentsScreen` conserve le calcul `montant prêt − borrowAmount` |
| Mode mock désactivé | Non | Oui | Oui | Non déclaré dans le rapport ; `USE_REAL_WEB_BACKEND = true` ; endpoints réels 200 |
| Migrations Flyway cohérentes | Non | Oui | Oui | Non déclaré dans le rapport ; 20 versions succès, checksums conformes |
| Données transactionnelles réelles | Oui | Partiellement | Non | Déclaré implicitement ; tables vides, états injectés par migrations |

### 10.1 Principales forces

1. Socle backend structuré et migré proprement.
2. Stockage décimal des montants et règles backend utilisant `BigDecimal`.
3. API documentée et endpoints principaux réellement accessibles.
4. Frontend aligné sur le backend réel, sans mode mock actif.
5. Correction du montant négatif vérifiée dans `LoansScreen` ; non appliquée à `RepaymentsScreen`.

### 10.2 Principaux manquements

1. Absence de sécurité effective.
2. Absence de sessions, de module de renflouement (hors calcul simplifié d’ouverture), de bilans, d’export PDF et de PIN opérationnel.
3. Absence d’historique transactionnel.
4. Divergences fortes entre le rapport et le code.
5. Neutralisations nombreuses et parfois contradictoires avec des écrans encore accessibles.

### 10.3 Fonctionnalités prioritaires à compléter

1. Sécurité API et rôles.
2. Traçabilité des opérations financières.
3. Assistance et statuts de validation.
4. Remboursement par prêt et affichage du statut réel.
5. Arbitrage sessions/agapè/renflouement (calcul d’ouverture à conserver ou supprimer)/bilans.
6. Proxy Gemini et suppression des secrets côté client.

### 10.4 Améliorations les plus pertinentes pour la prochaine version

Les améliorations les plus pertinentes sont celles des lignes 1 à 12 du tableau de la section 9, en particulier la sécurisation de l’API, le contrat frontend/backend unique, la traçabilité transactionnelle et la correction du workflow d’assistance. Les évolutions fonctionnelles lointaines (Mobile Money, IA prédictive, i18n) ne doivent être planifiées qu’après stabilisation du socle.

---

## 11. Conclusion générale

L’application actuellement présente est un système réel, démarré et connecté à une base de données réelle, mais elle ne correspond pas à la version décrite dans `output_15.pdf`. Le backend couvre correctement un noyau de gestion des membres, des prêts, des exercices et des paramètres ; le frontend consomme ce noyau et affiche des agrégats cohérents après chargement. En revanche, les modules les plus structurants du rapport — sessions, agapè, module de renflouement (hors calcul simplifié à l’ouverture), bilans, sécurité par rôle, PIN, proxy Gemini — sont absents ou neutralisés.

Le principal risque n’est pas une panne visible : c’est un écart silencieux entre la spécification annoncée, le code livré et les données réelles. Une prochaine version ne peut pas être cadrée sérieusement sans arbitrer d’abord ces écarts, sans restaurer l’historique transactionnel et sans sécuriser l’API. Le présent audit fournit les éléments factuels nécessaires à cet arbitrage ; il ne recommande aucune suppression de compte ni aucune modification de la base réelle.

---

## 12. Annexes

### Annexe A — Preuves d’audit et journal d’accès

| Preuve | Détail |
|---|---|
| Endpoints GET `:8080` | 200 sur `/api/membres`, `/api/postes`, `/api/prets`, `/api/versements`, `/api/sorties`, `/api/exercices`, `/api/exercices/en-cours`, `/api/parametres`, `/api/aides-parametres` |
| Endpoints absents | 404 sur `/api/sessions`, `/api/renfoulements`, `/api/bilan/mutuelle/exercice/x`, `/api/accounts/mutuelle` |
| Méthode non autorisée | 405 sur `GET /api/remboursements` |
| `/v3/api-docs` | 200 ; 61 opérations documentées |
| Navigateur CDP | Page `:19006` ; après reload, cartes administrateur cohérentes ; écran prêts sans montant négatif ; renflouement indisponible ; remboursements vides |
| TypeScript | `npx tsc --noEmit --pretty false` → 0 erreur |
| Base | `information_schema`, `SHOW CREATE TABLE`, `COUNT(*)`, agrégats uniquement ; aucune requête d’écriture |
| Services | MySQL isolé `:3307`, backend isolé `:8081`, backend réel `:8080`, Expo Web `:19006`, Metro `:19000`, Chrome CDP `:9222` laissés en cours |
| Audit source backend | 13 contrôleurs, 9 services, 13 entités, 10 dépôts, 20 migrations ; 61 endpoints déclarés ; `SecurityConfig` en `permitAll` ; aucun `@ControllerAdvice` ; `refuse_tr` contradictoire avec le `CHECK` V10 ; 16 `@Test` sous H2 sans Flyway |
| Fichiers temporaires de preuve | `/tmp/opencode/output_15.txt`, `/tmp/opencode/api-docs.json`, `/tmp/opencode/tsc-audit-final-readonly.log` |

### Annexe B — Abréviations

| Abréviation | Signification |
|---|---|
| BF | Besoin fonctionnel |
| CU | Cas d’utilisation |
| SG | Secrétaire Général |
| TR | Trésorier |
| CDP | Chrome DevTools Protocol |
| RBAC | Contrôle d’accès basé sur les rôles |
| JWT | JSON Web Token |
| CRUD | Create, Read, Update, Delete |
| DDL / DML | Data Definition Language / Data Manipulation Language |

### Annexe C — Attestation de lecture seule

Le présent audit a été conduit sans modification du code source, des configurations, de la base de données, des comptes ou des fichiers existants. Aucune migration n’a été lancée. Aucun secret, mot de passe, jeton ou donnée personnelle identifiable n’a été reproduit. Aucun service temporaire n’a été arrêté. Le dossier `AUDIT_FONCTIONNEL_TECHNIQUE/` a été créé uniquement pour accueillir le livrable d’audit et sa version dérivée.
