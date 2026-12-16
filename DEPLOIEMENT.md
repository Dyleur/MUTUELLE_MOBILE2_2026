# Mettre l'application en ligne — Aiven (base) · Render (backend) · Vercel (frontend)

```
Navigateur / téléphone ──► Vercel (site web Expo) ──► Render (API Spring Boot) ──► Aiven (MySQL)
                           EXPO_PUBLIC_API_BASE_URL     DB_URL, DB_USER, DB_PASSWORD
```

- **Frontend** : l'adresse de l'API vient de la variable `EXPO_PUBLIC_API_BASE_URL`.
  Vide (en local) → `http://localhost:8080`. Sur Vercel → l'URL Render. Elle est intégrée **au moment de la construction** :
  après l'avoir changée, il faut redéployer.
- **Backend** : port lu dans `PORT` (fourni par Render), base lue dans `DB_URL` / `DB_USER` / `DB_PASSWORD`.
  En local, rien ne change (`./demarrer_backend.sh`).
- **Données** : au premier démarrage sur une base vide, Flyway crée les tables et charge le jeu de données du projet
  (60 membres, 4 postes, épargnes, 37 prêts, exercice 2026 ; mot de passe des comptes : `MonMot2Passe!`).

Fichiers de configuration fournis : `render.yaml` (racine) et `MUTUELLE_FRONTEND/vercel.json`.

> **Dépôt à utiliser** : Vercel et Render, liés au compte GitHub `Sherly4321`, n'ont pas accès au dépôt
> `Dyleur/MUTUELLE_MOBILE2_2026` (il appartient à Dyleur). Déployez depuis le fork
> **`Sherly4321/MUTUELLE_MOBILE2_2026`**, branche **`DEFO`**. Pour le mettre à jour :
> `git push fork DEFO` (ou `git push https://github.com/Sherly4321/MUTUELLE_MOBILE2_2026.git DEFO`).

---

## A. Base MySQL chez Aiven (gratuit)
1. Créez un compte sur https://aiven.io (connexion possible avec GitHub).
2. **Create service** → **MySQL** → offre **Free** → région la plus proche (ex. Europe) → **Create**.
3. Attendez l'état **Running** (quelques minutes).
4. Dans l'onglet **Overview → Connection information**, relevez : **Host**, **Port**, **User** (`avnadmin`),
   **Password**, **Database** (`defaultdb`).
5. Composez l'URL JDBC (remplacez hôte et port) :
   ```
   jdbc:mysql://<Host>:<Port>/defaultdb?sslMode=REQUIRED&serverTimezone=UTC
   ```
   Ne collez jamais le mot de passe dans le dépôt ni dans un message : il va uniquement dans Render.

## B. Backend sur Render
1. https://render.com → connexion avec GitHub (`Sherly4321`).
2. **New +** → **Blueprint** → choisissez le dépôt **`Sherly4321/MUTUELLE_MOBILE2_2026`** → branche **`DEFO`**.
   Render lit `render.yaml` et propose le service **`mutuelle-api`** (Docker, offre gratuite).
   *(Sans Blueprint : New + → Web Service → même dépôt, branche `DEFO`, Root Directory `mutuelle_web/Backend_Mutuelle`,
   Runtime **Docker**, Instance **Free**, Health Check Path `/api/hello`.)*
3. Renseignez les variables d'environnement :
   | Clé | Valeur |
   |---|---|
   | `DB_URL` | l'URL JDBC de l'étape A |
   | `DB_USER` | `avnadmin` |
   | `DB_PASSWORD` | le mot de passe Aiven |
4. **Apply / Create**. La première construction prend 5 à 10 minutes (Maven + Docker), le premier démarrage
   1 à 2 minutes (Flyway charge les données).
5. Relevez l'adresse du service, ex. `https://mutuelle-api.onrender.com`, et vérifiez :
   ```
   https://mutuelle-api.onrender.com/api/hello          → {"message": "...", "status": "success"}
   https://mutuelle-api.onrender.com/api/membres        → liste de 60 membres
   ```

## C. Frontend sur Vercel
1. https://vercel.com → connexion avec GitHub (`Sherly4321`).
2. **Add New… → Project** → importez **`Sherly4321/MUTUELLE_MOBILE2_2026`**.
3. **Root Directory** : `MUTUELLE_FRONTEND` (bouton *Edit*). Framework : *Other* — les commandes viennent de `vercel.json`
   (`npm install`, `npx expo export --platform web --clear`, dossier `dist`).
4. **Environment Variables** :
   | Clé | Valeur |
   |---|---|
   | `EXPO_PUBLIC_API_BASE_URL` | l'adresse Render de l'étape B, **sans barre finale** (ex. `https://mutuelle-api.onrender.com`) |
5. **Deploy**. À la fin, Vercel donne l'adresse publique, ex. `https://mutuelle-xxx.vercel.app`.
6. **Branche de production** : Settings → Git → *Production Branch* = `DEFO` (sinon chaque push sur DEFO crée seulement un aperçu).

## D. Vérifier
1. Ouvrez l'adresse Vercel et connectez-vous (la première connexion peut prendre jusqu'à une minute si le backend Render dormait).
2. Connectez-vous : **Responsable** · `secretaire_general@mutuelle.cm` · `MonMot2Passe!` → l'accueil affiche
   60 membres et 37 emprunts.
3. Testez aussi `president@mutuelle.cm` (lecture seule) et un membre (bouton **Membre**, ex. `bernabe.batchakui@univ-yaounde1.cm`).

## Pièges connus
| Symptôme | Cause et solution |
|---|---|
| La première connexion tourne 30 à 60 s | Offre gratuite de Render : le service s'endort après 15 min sans visite. Patientez (l'application attend jusqu'à 60 s) ; les appels suivants sont rapides. |
| Connexion impossible sur Vercel (« Pas de connexion ») alors que Render répond | `EXPO_PUBLIC_API_BASE_URL` absente ou ajoutée après la construction : renseignez-la puis **Redeploy**. |
| « Service injoignable » | Backend Render arrêté ou en échec : consultez *Logs* sur Render (souvent `DB_URL`, utilisateur ou mot de passe). |
| Échec Render `Communications link failure` | `DB_URL` incorrecte (hôte/port) ou `sslMode=REQUIRED` oublié. |
| Échec Render `Out of memory` | Le Dockerfile limite déjà la mémoire Java (`MaxRAMPercentage=75`) ; à défaut, passez à l'instance *Starter*. |
| Un lien direct (`…/gestion`) renvoie 404 | `vercel.json` (règle de réécriture vers `index.html`) n'est pas pris en compte : vérifiez que *Root Directory* = `MUTUELLE_FRONTEND`. |

## Sécurité — à savoir avant d'ouvrir au public
- Le backend n'émet **pas de jeton** : il accepte toutes les requêtes (`permitAll`). La séparation Secrétaire générale /
  Président est appliquée par l'interface. Toute personne connaissant l'adresse Render peut appeler l'API directement.
- Les comptes du jeu de données utilisent tous `MonMot2Passe!` : changez-les avant une diffusion réelle.
- N'utilisez **pas** de données réelles de membres sur ce déploiement tant que l'authentification par jeton (lot L1)
  n'est pas en place.
