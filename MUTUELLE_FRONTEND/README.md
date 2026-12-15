# Mutuelle ENSPY — Frontend

Application mobile et web de la Mutuelle des enseignants de l'École Polytechnique de Yaoundé.
Design repris de `responsive-frontend-main`, porté en **Expo SDK 54** (React Native 0.81, TypeScript strict),
**branché au backend** `../mutuelle_web/Backend_Mutuelle` (Spring Boot, Java 21, MySQL).

> **Nouveau poste ?** Suivez [`../INSTALLATION.md`](../INSTALLATION.md) : la base se crée vide et le backend la remplit tout seul avec les données du projet.

> **Mise en ligne ?** Voir [`../DEPLOIEMENT.md`](../DEPLOIEMENT.md) (Vercel pour ce frontend, Render pour le backend, Aiven pour MySQL).

## Démarrer

```bash
npm install                 # première fois
cp .env.example .env        # puis ajuster l'adresse du backend
npm run web                 # navigateur : http://localhost:19006
npx expo start              # téléphone : scanner le QR code avec Expo Go (SDK 54)
```

`.env` — seule variable (aucun secret côté client) :

| Usage | Valeur |
|---|---|
| Navigateur sur le même PC | vide, ou `EXPO_PUBLIC_API_BASE_URL=http://localhost:8080` (valeur par défaut) |
| Téléphone (Expo Go, même Wi-Fi) | `EXPO_PUBLIC_API_BASE_URL=http://<IP_DU_PC>:8080` (ex. `http://192.168.220.12:8080`) |
| En ligne (Vercel) | `EXPO_PUBLIC_API_BASE_URL=https://<service>.onrender.com`, saisie dans Vercel |

Après toute modification du `.env` : `npx expo start --clear`.

## Lancer le backend

```bash
cd ../mutuelle_web/Backend_Mutuelle
./installer_base_locale.sh    # une seule fois : base vide + .env.local
./demarrer_backend.sh         # sauvegarde puis démarrage, API sur http://localhost:8080
```

Au premier démarrage, Flyway applique les migrations manquantes (V21, V22, V23, V30 : structure uniquement).
**Sauvegardez la base avant** : `mysqldump -u <utilisateur> -p <base> > sauvegarde_$(date +%F).sql`.

## Comptes

Trois acteurs seulement (rapport de référence) :

| Espace | Bouton à la connexion | Identifiant | Mot de passe |
|---|---|---|---|
| Administration — Secrétaire générale (écriture) | Responsable | `secretaire_general@mutuelle.cm` | `MonMot2Passe!` |
| Tableau de bord — Président (lecture seule) | Responsable | `president@mutuelle.cm` | `MonMot2Passe!` |
| Espace membre | Membre | adresse e-mail du membre (ex. `bernabe.batchakui@univ-yaounde1.cm`) | `MonMot2Passe!` |

Mots de passe initiaux du jeu de données (`description.md` du backend) ; ils peuvent avoir été changés sur votre base.
Les postes Trésorier et Commissaire aux comptes ne sont pas pris en charge par l'application.

## Vérifier

```bash
npm run typecheck                     # TypeScript strict : 0 erreur
npx expo export --platform web        # le bundle se construit
```

## Documentation
- [docs/NAVIGATION_MAP.md](docs/NAVIGATION_MAP.md) — espaces, entrées, écrans.
- [docs/CONTRAT_FRONTEND.md](docs/CONTRAT_FRONTEND.md) — écran → service → route, écarts avec le contrat.

Police Inter (SIL Open Font License, `assets/fonts/OFL-Inter.txt`).
