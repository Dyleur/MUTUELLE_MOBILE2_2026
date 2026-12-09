# Guide de test — Mutuelle Mobile sur la base réelle `mutuelle_web`

Ce guide décrit comment vérifier l’application mobile **uniquement** avec la base réelle
`mutuelle_web` et son backend Spring Boot existant. Aucune donnée fictive, aucune table
supplémentaire et aucun compte générique n’ont été introduits.

## 1. Prérequis

| Composant | État attendu |
|---|---|
| MySQL local | port `3306`, base isolée `mutuelle_db_reelle`, utilisateur applicatif `mutuelle_app` |
| Backend web | `mutuelle_web/Backend_Mutuelle`, démarré sur le port `8080` |
| Frontend web | Expo web sur le port `19006` |
| Frontend natif | Metro sur le port `19000`, Expo Go sur le téléphone |
| Adresse LAN du poste | `10.97.145.254` (à remplacer si l’IP change) |
| Node | Node 22 local (`/home/x/.local/node-v22.23.5-linux-x64/bin`) ; Node 18 système est insuffisant |

Le mot de passe MySQL est fourni uniquement par variable d’environnement
(`MYSQL_PWD`) et n’est pas écrit dans les fichiers du projet.

### Démarrage

```bash
# Backend (depuis mutuelle_web/Backend_Mutuelle)
export MYSQL_PWD=<mot_de_passe_fourni_separément>
mvn spring-boot:run
# Vérification
curl http://127.0.0.1:8080/api/membres | jq 'length'

# Frontend web
export PATH=/home/x/.local/node-v22.23.5-linux-x64/bin:$PATH
cd MUTUELLEFRONT-main/MUTUELLE_MOBILE_FRONTEND_2025
EXPO_PUBLIC_API_BASE_URL=http://10.97.145.254:8080 npx expo start --web --host lan --port 19006

# Frontend natif (Expo Go)
EXPO_NO_DOCTOR=1 EXPO_NO_VERSION_CHECK=1 EXPO_PUBLIC_API_BASE_URL=http://10.97.145.254:8080 \
  npx expo start --host lan --port 19000
```

URL d’accès :

- Navigateur : `http://<IP_LAN>:19006`
- Téléphone : `exp://<IP_LAN>:19000` (le port `19006` sert du HTML et **ne doit pas**
  être ouvert dans Expo Go)

## 2. Sauvegarde et état de référence

- Originaux avant intervention : `_BACKUP_AVANT_MIGRATION_20261125_215647`
- Dump après application des migrations Flyway V1→V20 :
  `/tmp/opencode/db-backups/mutuelle_db_reelle_apres_flyway_20261125.sql`
- Comptages de référence : **60 membres**, **4 postes**, **37 prêts**,
  **0 versement**, **0 sortie**, **1 exercice** (`Exercice 2026`, ouvert le 2026-01-01).
- Paramètres réels : inscription `50 000 FCFA`, solidarité `150 000 FCFA`,
  taux d’intérêt `3 %`, facteur emprunt `5`, caisse épargne `19 186 064 FCFA`.

Ne jamais exécuter `reset_operational_data.sql` : il est destructif.

## 3. Scénario A — connexion membre

1. Ouvrir l’application, onglet **Membre**.
2. Saisir un courriel réel, par exemple `bernabe.batchakui@univ-yaounde1.cm`,
   et le mot de passe initial réel fourni séparément (non reproduit ici).
3. Appuyer sur **Se connecter**.

Résultat attendu (vérifié dans le navigateur) :

- endpoint appelé : `POST /api/auth/login-membre`, réponse `{success:true,...}`, HTTP 200 ;
- tableau de bord : `Bonjour, Bernabé`, épargne `2 520 160 FCFA`, dette `7 600 000 FCFA` ;
- inscription `50 000 FCFA sur 50 000 FCFA (100 %)`, solidarité
  `150 000 FCFA sur 150 000 FCFA (100 %)`, statut **En règle** ;
- exercice `Exercice 2026`, `NOMBRE D'EMPRUNTS 4` (prêts du membre, pas le total global) ;
  l’écran admin **Prêts & Crédits** affiche `13 Actifs` et `44 520 000 FCFA Restant`
  (les 37 prêts sont regroupés par membre endetté) ;
- **Potentiel d’Emprunt** affiche le message réel du backend
  (`Vous avez déjà un emprunt non remboursé.`) et non un plafond calculé localement ;
- `SESSION` affiche `Non disponible avec cette base réelle` (aucune table de sessions).

Le stockage local contient `mutuelle_current_user` avec l’utilisateur réel,
**sans token ni rafraîchissement**.

Vérification négative : un courriel inconnu avec un mot de passe quelconque doit
donner HTTP 401 et le message `Adresse courriel ou mot de passe incorrect`.

## 4. Scénario B — connexions responsables

Ouvrir l’onglet **Responsable** puis tester successivement :

| Login réel | Poste | Rôle affiché |
|---|---|---|
| `president@mutuelle.cm` | `PRESIDENT` | PRÉSIDENT |
| `tresorier@mutuelle.cm` | `TRESORIER` | TRÉSORIER |
| `secretaire_general@mutuelle.cm` | `SECRETAIRE_GENERAL` | ADMINISTRATEUR |
| `commissaire_aux_comptes@mutuelle.cm` | `COMMISSAIRE_AUX_COMPTES` | ADMINISTRATEUR |

Endpoint : `POST /api/auth/login-administration`, corps `{login,password}`, HTTP 200.

Tableau de bord attendu après connexion :

- `Trésor Total (Épargne)` : `19 186 064 FCFA` ;
- `Emprunts en cours` : `44 520 000 FCFA` (somme des 37 prêts non remboursés) ;
- `Total Inscriptions (Situation)` : `3 000 000 FCFA` (60 × 50 000, dettes nulles) ;
- `Nombre Total de Membres` : `60 membres` ;
- écran **Inscriptions** : `60 Membres`, `49 Complète`, `0 En Cours`, `3.0M Total (CFA)`
  (49 membres actifs ont soldé l’inscription ; 11 sont marqués `Inactif` dans la base) ;
- écran **Solidarité** : `24 Soldés`, `36 En attente` (40 % de collecte) ;
- exercice `Exercice 2026`, session `Aucune session`.

Les rôles sont **indicatifs côté interface** : la `SecurityConfig` du backend web
autorise toutes les requêtes (`anyRequest().permitAll()`). Le frontend n’envoie aucun JWT.

## 5. Scénario C — lectures réelles (sans écriture)

Les endpoints suivants doivent répondre HTTP 200 et refléter la base :

```
GET /api/membres
GET /api/parametres
GET /api/exercices/en-cours
GET /api/aides-parametres
GET /api/postes
GET /api/prets
GET /api/versements          -> [] (0 versement)
GET /api/sorties             -> [] (0 sortie)
GET /api/membres/{id}/solde-total
GET /api/membres/{id}/eligible-pret
GET /api/membres/{id}/eligible-aide
```

Dans l’application, ouvrir successivement les modules **Inscriptions**, **Solidarité**,
**Épargne**, **Emprunts**, **Assistances** et **Paramètres** ; vérifier qu’aucune requête
vers une URL legacy (`/auth/*`, `/api/accounts/*`, `/api/sessions/*`, `/api/bilan/*`)
n’apparaît dans la console réseau. Les montants affichés doivent provenir des endpoints
ci-dessus.

## 6. Fonctionnalités explicitement indisponibles

Ces fonctions n’existent ni dans le schéma Flyway V1→V20 ni dans les contrôleurs du
backend web. L’application les signale par « **Non disponible avec cette base réelle** »
au lieu d’appeler un endpoint inexistant :

- sessions (création, clôture, statut) ;
- renflouement (simulation, paiements, statistiques) ;
- export PDF des bilans ;
- authentification par code PIN et notifications push ;
- comptes génériques `/api/accounts/*`, contexte agrégé `/api/context`, bilans `/api/bilan/*` ;
- changement d’adresse électronique et de PIN (absents du backend web).

À l’inverse, la modification du mot de passe (`POST /api/membres/{id}/modifier-mot-de-passe`)
et la mise à jour des informations d’un membre (`PUT /api/membres/{id}`) existent dans le
backend web : elles n’ont **pas** été exercées pendant ces tests afin de ne pas modifier
les données réelles.

Aucune opération destructive (suppression de membre, exercice, prêt, versement) ne doit
être réalisée pendant ces tests.

## 7. Checklist rapide

- [ ] Backend `8080` et endpoints de lecture OK
- [ ] Connexion membre réelle OK, données cohérentes
- [ ] Mauvais identifiants -> 401
- [ ] Quatre connexions responsables OK
- [ ] Modules admin lisent les données réelles
- [ ] Renflouement / PDF / PIN / push signalés indisponibles
- [ ] Expo Go ouvert via `exp://<IP>:19000` (pas `19006`)
- [ ] Aucun secret reproduit dans le code ou le guide
- [ ] Aucune table ni donnée fictive créée
