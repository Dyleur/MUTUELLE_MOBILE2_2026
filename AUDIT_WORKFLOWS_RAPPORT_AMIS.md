# Audit des workflows annoncés dans `output_15.pdf`

Date : 26 novembre 2026  
Source auditée : `output_15.pdf` — *Rapport Final, Projet Mutuelle Mobile, refonte et modernisation, 2025/2026* (texte extrait dans `/tmp/opencode/output_15.txt`).  
Système effectivement déployé : frontend Expo `MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025` + backend `mutuelle_web/Backend_Mutuelle` (MySQL `mutuelle_db_reelle`, Flyway V1→V20, `http://10.97.145.254:8080`).

## 0. Méthode et légende

L’audit confronte chaque annonce du rapport à trois sources de preuves :

1. **Code** : services, hooks, écrans et adaptation frontend (`src/services`, `src/hooks`, `src/screens`, `src/adapters`) ; contrôleurs et services backend (`src/main/java/com/mutuelle/api/...`).
2. **Base réelle** : tables et valeurs lues via MySQL en lecture seule sur `mutuelle_db_reelle`.
3. **Exécution observée** : navigateur (Chromium CDP, `http://localhost:19006`) et Android (Expo Go, `exp://10.97.145.254:19000`), complétée par les appels API directs en GET.

| Symbole | Signification |
|---|---|
| ✅ | **Vérifié en exécution** (interface, appel API ou écriture sur la base isolée — voir §4) |
| 🟡 | **Implémenté et branché**, mais **non exécuté** : nécessite une écriture dans la base réelle, non autorisée pendant cet audit |
| 🟠 | **Partiel / divergent** : une partie seulement est présente, le reste est absent du schéma réel ou du contrat annoncé |
| ❌ | **Non disponible / non conforme** : aucun endpoint, aucune table, ou fonction neutralisée explicitement |

> Important : le rapport décrit une architecture **PostgreSQL + JWT + sessions + comptes + bilans PDF + proxy Gemini**. Le système réellement livré repose sur **MySQL + `permitAll` sans JWT + `exercices`/`versements`/`sorties` + aucun endpoint `/api/bilan` + appel Gemini direct depuis le frontend**. Les écarts ci-dessous ne sont pas des régressions de la migration : ils viennent de ce que le rapport décrit le backend mobile 2025 (`MUTUELLE_MOBILE_BACKEND_2025-main`), alors que la source de vérité imposée est la base `mutuelle_web`.

### Écart d’architecture résumé

| Annonce du rapport | Réalité vérifiée |
|---|---|
| PostgreSQL, `ddl-auto=update` | MySQL, migrations Flyway V1→V20, `ddl-auto=validate` |
| JWT access + refresh, rôles Spring Security | `POST /api/auth/login-{membre,administration}`, `{login,password}`, **aucun token**, `anyRequest().permitAll()` |
| Tables `members`, `accounts_member`, `transactions`, `sessions` | Tables `membres`, `postes`, `parametres_generaux`, `versements`, `sorties`, `prets`, `remboursements`, `exercices` |
| Bilan PDF `/api/bilan/*` | Aucun endpoint `/api/bilan` ; export neutralisé |
| Backend proxy Gemini (clé jamais côté client) | `GoogleGenerativeAI` instancié dans le frontend via variable d’environnement `EXPO_PUBLIC_*` |
| PIN, push, réouverture de session | Aucun champ, aucune table, aucun endpoint correspondant dans la base réelle |

---

## 1. Matrice des besoins fonctionnels BF-01 → BF-24

| ID | Besoin annoncé | Statut | Preuve / précision |
|---|---|---|---|
| **BF-01** | SG : s’authentifier avec identifiant + mot de passe | ✅ | `POST /api/auth/login-administration` → HTTP 200 pour les 4 postes ; `secretaire_general@mutuelle.cm` connecté dans l’app. |
| **BF-02** | SG : créer, consulter, modifier, supprimer un membre | 🟠 | Consultation ✅ (`/api/membres`, 60 membres). Création ✅ et modification ✅ vérifiées sur base isolée (201 / 200 ; le PUT exige désormais l’entité complète). **Suppression ❌** : aucun `DELETE /api/membres`, aucun bouton dans l’UI. |
| **BF-03** | Inscription soldée en une seule opération | ❌ | Confirmé bloqué : `POST /api/versements/inscription` répond **400 « déjà soldée »** car le backend crée `detteInscription = 0` et `PUT /api/membres/{id}` ne met pas à jour ce champ. 0 membre réel n’a de dette d’inscription. |
| **BF-04** | Paiement de solidarité en une ou plusieurs tranches | ✅ | Vérifié sur base isolée : 2 versements de 75 000 créés (201) et acceptés (200), dette 150 000 → 0. 36 membres réels ont encore une dette de solidarité. |
| **BF-05** | Créer une session (période + agapè) | ❌ | Aucune table `sessions` dans Flyway V1→V20. `session.service.ts` : `createSession()` lève « Non disponible avec cette base réelle ». Aucun champ agapè. |
| **BF-06** | Créer/clôturer un exercice avec report des soldes | 🟠 | Ouverture branchée ; clôture **testée et refusée (400)** : « Impossible de clôturer l’exercice s’il y a des prêts en cours. » **Report des soldes ❌** : `ExerciceService.cloturerExercice()` ne change que `statut` et `dateFermeture`. Lecture de l’exercice en cours ✅. |
| **BF-07** | Emprunt : versement 97 % après vérification d’éligibilité | 🟠 | Éligibilité ✅ (`{eligible:true, montantMaximum:400000}`), demande ✅, acceptation SG ✅ puis TR ✅ → prêt créé ; confirmation membre refusée (400 : « plus requise, finalisé dès validation du trésorier »). **97 % divergent** : 3 % répartis immédiatement aux créanciers, sans provision jusqu’à clôture. |
| **BF-08** | Remboursement partiel ou total d’emprunt | ✅ | Vérifié sur base isolée : demande 25 000 (201) puis validation (200), dette 100 000 → 75 000. |
| **BF-09** | Pénalité 15 000 FCFA après 3 mois sans remboursement | 🟠 | Paramètre réel 15 000 ✅ ; test sur un prêt récent → **400 « pas encore à échéance »**. Déclenchement « après 3 sessions » ❌ (pas de sessions). Non appliquée. |
| **BF-10** | Modifier profil : email, mot de passe, PIN | 🟠 | Mot de passe ✅ vérifié (200 + reconnexion). Nom/téléphone ✅ après correction du PUT complet. **Email ❌**, **PIN ❌** (absents de la base réelle). |
| **BF-11** | Paiement du renflouement après clôture | ❌ | Aucune table ni endpoint de renflouement (404 confirmé). Écran = « Non disponible avec cette base réelle » (navigateur **et** Android). |
| **BF-12** | Versement d’une assistance à un membre éligible | 🟠 | Éligibilité ✅ (`{eligible:true}`), demande ✅, workflow complet SG→TR→membre ✅ vérifié sur base isolée. **Mais le mobile n’appelle aucun endpoint de validation** : l’opération reste en attente depuis l’UI. |
| **BF-13** | Dépôt ou retrait d’épargne | 🟠 | Dépôt ✅ (100 000 accepté) et retrait ✅ (20 000, SG/TR/membre) vérifiés côté API isolée ; **workflow de validation absent du mobile**. Solde affiché ✅ (2 520 160 FCFA pour le membre témoin). |
| **BF-14** | Bilan financier global, par exercice et par session | 🟠 | Global ✅ sous forme de tableau de bord (19 186 064 FCFA d’épargne, 44 520 000 FCFA d’emprunts, 3 000 000 FCFA d’inscriptions). **Par exercice ❌** (404 `/api/bilan`), **par session ❌**. Export PDF neutralisé. |
| **BF-15** | Configurer les paramètres globaux | ✅ | Vérifié sur base isolée : `PUT /api/parametres` (200), `montantSolidarite` 150 000 → 160 000, relu à 160 000. |
| **BF-16** | Assistant virtuel IA | 🟠 | Écran et FAB présents et accessibles ✅ ; mais le client instancie `GoogleGenerativeAI` directement avec `EXPO_PUBLIC_GEMINI_API_KEY_DEV` / `EXPO_PUBLIC_API_KEY`. Aucune clé n’est fournie dans l’environnement livré et le backend web n’a aucun proxy Gemini → réponse IA **non démontrée fonctionnelle**. Architecture non conforme au rapport. |
| **BF-17** | Président / trésorier : s’authentifier | ✅ | 4 connexions `login-administration` → HTTP 200 (`PRESIDENT`, `TRESORIER`, `SECRETAIRE_GENERAL`, `COMMISSAIRE_AUX_COMPTES`) ; dashboard président vérifié sur Android. |
| **BF-18** | Tableau de bord admin en lecture seule | ✅ | Navigateur et Android : trésor, emprunts, inscriptions, 60 membres, exercice en cours, modules Inscriptions / Solidarité / Emprunts / Renflouement. |
| **BF-19** | Membre : identifiants **+ code PIN** | 🟠 | Identifiants ✅ (`login-membre` HTTP 200, « Bonjour, Bernabé »). **PIN ❌** : `PinContext` ne bloque plus l’accès, `PinScreen` hors parcours, aucun `pin` en base. |
| **BF-20** | Solde d’épargne + historique des dépôts | 🟠 | Solde ✅. Historique 🟠 reconstruit depuis `/api/versements` (`transaction.service.ts`, `saving.service.ts`) mais **0 versement en base** → liste vide (données réelles, pas un bug d’affichage). |
| **BF-21** | Dettes : solidarité, renflouement, emprunt | 🟠 | Solidarité et emprunt ✅ (150 000/150 000 ; 7 600 000 FCFA ; message d’emprunt en cours). **Renflouement ❌** : champ absent, valeur neutre explicitement documentée dans `account.service.ts`. |
| **BF-22** | Historique complet des transactions | 🟠 | Reconstruction à partir de `versements` + `sorties` ✅ techniquement ; **0 versement et 0 sortie en base** → historique vide. Aucune table `transactions` dans le schéma réel. |
| **BF-23** | Membre : modifier email, mot de passe, PIN | 🟠 | Mot de passe 🟡, nom/téléphone 🟡, email ❌, PIN ❌ (identique à BF-10). |
| **BF-24** | Membre : assistant IA | 🟠 | Identique à BF-16. |

---

## 2. Règles métier critiques (§4.3.1 → 4.3.5)

| Règle annoncée | Statut | Confrontation avec le système livré |
|---|---|---|
| **4.3.1** Renflouement en fin d’exercice (`calculateAndAssignRenfoulementForExercice()`, 5 étapes, membres de référence, répartition équitable) | ❌ | Aucune table `renfoulements`, aucun champ `unpaidRenfoulement` réel, aucun appel à `ExerciceService` correspondant. `ExerciceService.cloturerExercice()` ne fait que passer `en cours` → `ferme` et refuser si des prêts sont ouverts. Service frontend neutralisé. |
| **4.3.2** Paiement du renflouement avec ventilation entre caisse Inscription et fonds social, transactions parent/enfants | ❌ | Aucune table de renflouement ni de transactions hiérarchiques (`parentTransaction` n’existe pas dans le schéma V1→V20). Aucun endpoint de paiement. |
| **4.3.3** Intérêts accumulés puis redistribués à la clôture, arrondi au 25 FCFA inférieur, pénalité après 3 sessions, contrôle de solvabilité | 🟠 | Intérêt calculé à l’emprunt (`taux 3 %`) et réparti **immédiatement** entre les autres épargnants via `listeCreatiers` (`SortieService.java:400-432`) ✅ partiel. Aucun accumulateur `totalInteretAmount`, aucun arrondi `floorToNearest25`, aucun décompte de sessions, pas de notification de suspension. Pénalité de 15 000 FCFA seulement en paramètre + action manuelle. |
| **4.3.4** Deux caisses distinctes `INSCRIPTION` / `SOCIAL` dans `AccountMutuelle`, chaque opération génère une transaction typée | 🟠 | Les deux caisses existent bien, mais **dans `parametres_generaux`** (`caisse_inscriptions`, `caisse_solidarites`, `caisse_epargnes`), pas dans une table `account_mutuelle`. Valeurs réelles : 0 / 0 / 19 186 064 FCFA. Aucune transaction typée par caisse. Le rapport parle de « fonds social » ; le frontend affiche le libellé réel « caisseSolidarites ». |
| **4.3.5** Backend proxy Gemini, clé jamais exposée au client, contexte financier envoyé au backend | ❌ | `src/services/chatbot.service.ts` importe `GoogleGenerativeAI` et appelle le modèle depuis le navigateur/téléphone. La clé est lue depuis des variables `EXPO_PUBLIC_*` (aucune valeur embarquée dans le dépôt, mais exposeable dans le bundle). Aucun endpoint Gemini dans `mutuelle_web/Backend_Mutuelle`. |

---

## 3. Scénarios de validation T01 → T12 (tableau 4.3 du rapport)

Le rapport affiche « ✓ Conforme » pour 11 scénarios et « echec » pour T06. **Aucun de ces résultats n’est reproductible dans le livrable actuel** : les tests Mockito/Testcontainers décrits en §4.5.1 n’existent pas dans les dépôts livrés (les seuls tests présents sont `ApiApplicationTests.java` et `MutuelleMobilleApplicationTests.java`, simples tests de contexte Spring).

| Scénario | Résultat annoncé | Statut ici | Explication |
|---|---|---|---|
| **T01** Inscription en cours d’exercice, solde renflouement nul | ✓ Conforme | 🟠 | Endpoint inscription ✅ branché, non exécuté. Aucun solde de renflouement dans le schéma : la première assertion du scénario est **invérifiable**. |
| **T02** Refus d’emprunt au-dessus de épargne × coefficient | ✓ Conforme | 🟡 | `verifierEligibilitePret()` (`SortieService.java:164`) applique bien `facteurEmprunt = 5` ; message backend vérifié en lecture. Refus effectif non exécuté (écriture). |
| **T03** Versement 97 %, 3 % provisionnés pour clôture | ✓ Conforme | 🟠 | 3 % déduits et répartis aux créanciers ✅ côté backend web ; **provision jusqu’à clôture ❌** (pas de sessions). |
| **T04** Redistribution intérêts, arrondi au 25 FCFA inférieur | ✓ Conforme | 🟠 | Répartition proportionnelle via `listeCreatiers` ✅ ; arrondi au 25 FCFA ❌ absent. Non exécuté. |
| **T05** Pénalité 15 000 FCFA après 3 mois / 3 sessions | ✓ Conforme | 🟠 | Montant ✅, vérification par date d’échéance ✅, 3 sessions ❌ (inexistantes). Action non exécutée. |
| **T06** Solidarité impayée > 6 mois → assistance refusée | echec (annoncé) | 🟠 | Le rapport lui-même indique un échec. Le backend web n’a pas de notion de « 6 sessions » ; `/eligible-aide` existe mais n’est pas appelé par le frontend. |
| **T07** Renflouement en fin d’exercice, surplus en caisse Inscription | ✓ Conforme | ❌ | Aucun renflouement dans la base réelle. |
| **T08** Statut Inactif si dette ≥ 250 000 FCFA | ✓ Conforme | 🟠 | champ `etat` réel observé (`a jour`, `Inactif`, `non a jour`) et `is_active = etat !== "Inactif"` côté frontend ✅ ; règle automatique « dette ≥ 250 000 » ❌ absente du backend web. Le trésorier est `Inactif` et le commissaire `non a jour` : états réels, non recalculés automatiquement ici. |
| **T09** Secrétaire seule peut éditer (403 pour président/trésorier/membre) | ✓ Conforme | ❌ | `SecurityConfig` du backend web est en `anyRequest().permitAll()` : **aucun 403 métier**. Les rôles affichés dans l’app sont indicatifs ; l’autorisation serveur n’existe pas. |
| **T10** Agapè débitée de la caisse Inscription | ✓ Conforme | ❌ | Ni agapè, ni création de session, ni débit correspondant dans le schéma réel. `caisse_inscriptions = 0`. |
| **T11** Retrait d’épargne sans emprunt en cours | ✓ Conforme | ✅ | Vérifié sur base isolée : retrait 20 000 créé, accepté SG/TR, confirmé membre, épargne 100 000 → 80 000. |
| **T12** Remboursement partiel, solde restant mis à jour | ✓ Conforme | ✅ | Vérifié sur base isolée : remboursement 25 000 créé et validé, dette 100 000 → 75 000. |

---

## 4. Tests d’écriture sur base isolée (complément)

Afin de ne pas toucher à `mutuelle_db_reelle`, un environnement jetable a été monté :

- instance MySQL temporaire sur `127.0.0.1:3307` (`/tmp/opencode/mysql-audit`), base `mutuelle_db_audit` importée depuis le dump de sauvegarde (60 membres, 37 prêts, paramètres identiques) ;
- seconde instance du **même backend web** sur `http://127.0.0.1:8081`, avec `DB_NAME=mutuelle_db_audit` ;
- scénarios exécutés par appels HTTP directs, journaux dans `/tmp/opencode/audit-write-results.txt`, `audit-write-results2.txt` et `audit-fix-verification.txt`.

Aucune requête d’écriture n’a été envoyée au backend de production (`:8080`) ni à `mutuelle_db_reelle`.

| Scénario | Résultat observé | Code |
|---|---|---|
| BF-02 création d’un membre | Membre créé, UUID retourné | 201 |
| BF-01 connexion de ce membre | `{success:true}` | 200 |
| BF-02 modification du membre | Nom/téléphone mis à jour | 200 |
| BF-03 versement inscription | **Refusé** : « L’inscription de ce membre est déjà soldée. » | 400 |
| BF-04 solidarité en 2 tranches (75 000 + 75 000) | 2 versements créés et acceptés, dette 150 000 → 0 | 201 / 200 |
| BF-13 dépôt épargne 100 000 | Versement créé et accepté, épargne 0 → 100 000 | 201 / 200 |
| BF-13 retrait 20 000 | Demande créée, acceptée SG, acceptée TR, confirmée membre ; épargne → 80 000 | 200 |
| BF-07 éligibilité prêt | `{eligible:true, montantMaximum:400000}` (épargne × 5) | 200 |
| BF-07 demande de prêt 100 000 | Sortie créée, acceptée SG puis TR → **prêt créé** ; confirmation membre refusée (« plus requise, finalisé dès validation du trésorier ») | 200 / 400 |
| BF-08 remboursement 25 000 | Demande créée, validée ; dette 100 000 → 75 000 | 201 / 200 |
| BF-12 aide « Maladie » 100 000 | Demande créée, acceptée SG, acceptée TR, confirmée membre | 200 |
| BF-10 changement de mot de passe | Mot de passe modifié, reconnexion réussie | 200 |
| BF-15 mise à jour des paramètres | `montantSolidarite` 150 000 → 160 000, relu ensuite | 200 |
| BF-06 clôture d’exercice | **Refusée** : « Impossible de clôturer l’exercice s’il y a des prêts en cours. » | 400 |
| BF-09 pénalité sur prêt récent | **Refusée** : « L’emprunt n’est pas encore arrivé à échéance. » | 400 |
| Absence de `/api/renfoulements`, `/api/sessions`, `/api/bilan/*`, `/api/accounts/*`, `/auth/refresh` | Confirmé : 404 pour les 5 | 404 |

### Défauts mis en évidence et corrigés

1. **`PUT /api/membres/{id}` rejette les payloads partiels** (erreur 400 `@Valid`, champs `couriel`/`nom`/`telephone` obligatoires). `auth.service.ts` (`updateProfile`) et `member.service.ts` (`updateMemberBasicInfo`) envoyaient uniquement les champs modifiés. Ils lisent désormais l’entité complète avant de fusionner les changements. Vérifié : PUT avec entité complète → **200**.
2. **BF-03 est structurellement bloqué** : `POST /api/membres` crée `detteInscription = 0`, et `MembreService.updateMembre()` ne met à jour que nom/prénom/courriel/téléphone/photo. Tentative d’initialisation de la dette via PUT → la dette reste à 0 → versement refusé. Aucun endpoint ne permet d’ouvrir cette dette : **aucune valeur n’a été inventée pour contourner la limite**. Sur les 60 membres réels, `detteInscription > 0` pour 0 d’entre eux : l’inscription ne peut donc être enregistrée pour aucun membre.
3. **Le workflow de validation n’existe pas dans le mobile** : le frontend appelle `demande-pret`, `demande-retrait` et `demande-aide`, mais aucun service/hook/écran n’appelle `accepter-sg`, `accepter-tr`, `confirmer-membre` ou `valider`. Les opérations restent donc **en attente** côté backend ; seules les écritures API ont pu être finalisées pendant l’audit.
4. **Le prêt est finalisé dès l’acceptation du trésorier** (confirmation membre refusée avec un 400 explicite). Le rapport décrit un autre enchaînement.
5. **Affichage négatif dans l’écran Emprunt (cas Mme Boyomo)** : `LoansScreen.tsx` calculait `montant_rembourse = montant_emprunte - borrowAmount`, or `borrowAmount` est la **dette totale du membre** (`membres.dette`), pas le reste du prêt affiché. Mme Marthe Boyomo O. a 5 prêts `non rembourse` totalisant **7 300 000 FCFA** (300 000 + 1 000 000 + 1 000 000 + 2 500 000 + 2 500 000) et **aucun remboursement**. Pour le prêt le plus récent de 2 500 000 FCFA, l’écran affichait donc `2 500 000 − 7 300 000 = −4 800 000 FCFA` (« -4million »). Corrigé : le reste et le déjà-payé sont désormais calculés par prêt à partir des remboursements **validés** (`valide_tr`) renvoyés par `/api/prets/{id}/remboursements` ; la dette agrégée ne sert plus qu’à filtrer les prêts en cours. Vérifié : `npx tsc --noEmit` → 0 erreur (`/tmp/opencode/tsc-loan-negative-fix.log`).

---

## 5. Bilan — ce qui marche / ne marche pas

### ✅ Marche (vérifié en exécution)

1. Authentification des 60 membres et des 4 comptes à responsabilité (navigateur, Android, API).
2. Tableau de bord membre et administrateur avec les valeurs réelles ; modules de consultation (Inscriptions, Solidarité, Emprunts, Comptes, Historique).
3. Écritures backend validées sur base isolée : création/modification de membre, solidarité en tranches, épargne/retrait, prêt, remboursement, aide, paramètres, mot de passe.
4. Lecture de la configuration réelle et des types d’aides.
5. Navigation et affichage explicite des fonctions indisponibles (Renflouement, session, bilan PDF), sur navigateur **et** Android.
6. HTTP 401 sur identifiants invalides ; aucun token JWT n’est envoyé.

### ❌ Ne marche pas / n’existe pas avec cette base

1. Inscription d’un membre (BF-03) : dette à zéro, aucun endpoint pour l’ouvrir.
2. Sessions, agapè, renflouement, bilans PDF, PIN, push, refresh token, comptes génériques.
3. Suppression de membre, modification de l’email.
4. Autorisation serveur par rôle (backend en `permitAll`).
5. Conversation IA conforme au rapport (proxy backend absent, clé non configurée dans l’environnement livré).
6. Finalisation des demandes depuis le mobile : l’UI sait créer une demande, pas la valider.
7. Clôture d’exercice tant que 37 prêts restent `non rembourse`.

### Limites de cet audit

- Aucune écriture n’a été effectuée dans `mutuelle_db_reelle` : tous les tests d’écriture ont eu lieu sur la copie isolée.
- Le rapport cite des tests unitaires/Testcontainers absents des dépôts livrés : ses « ✓ Conforme » ne peuvent pas être confirmés ici.
- Les données réelles contiennent 0 versement et 0 sortie : les écrans d’historique sont structurellement vides, ce qui n’est pas une panne de l’application.

---

## 6. Note sur la provenance

Il n’est pas possible de présenter le backend web comme « le backend de Mutuelle Mobile 2 » sans falsifier la provenance du système : les schémas, les routes, l’authentification et les dépendances diffèrent radicalement (voir §0 et le rapport de comparaison en annexe de `COMPTE_RENDU_TESTS_MUTUELLE.md`). Ce qui a été fait, et qui est vérifiable, est une **couche de compatibilité transparente** (`src/adapters/`) qui conserve les noms et la UX des modèles mobiles tout en lisant exclusivement la base réelle. Les livrables indiquent explicitement le backend utilisé.
