# Installer et tester le projet sur un nouveau poste

Ce guide s'adresse à toute personne qui clone la branche `DEFO`. **Aucune base n'est à récupérer** :
le jeu de données du projet (60 membres, 4 postes, épargnes, 37 prêts, exercice 2026) est écrit dans les
migrations Flyway du dépôt (`mutuelle_web/Backend_Mutuelle/src/main/resources/db/migration`, V16 à V19).
Le backend le charge tout seul dans une base MySQL vide au premier démarrage.

Chaque poste a sa propre base : une opération faite sur un poste n'apparaît pas sur les autres.

## 1. Prérequis
| Outil | Version | Vérifier |
|---|---|---|
| Java (JDK) | 21 | `java -version` (sur Ubuntu : `sudo apt install openjdk-21-jdk`) |
| MySQL | 8 | `mysql --version` (serveur démarré sur le port 3306) |
| Node.js | 20 ou plus | `node -v` |
| Téléphone (facultatif) | Expo Go compatible SDK 54 | Play Store / App Store |

## 2. Récupérer la branche
```bash
git clone -b DEFO https://github.com/Dyleur/MUTUELLE_MOBILE2_2026.git
cd MUTUELLE_MOBILE2_2026
```

## 3. Backend (terminal 1)
```bash
cd mutuelle_web/Backend_Mutuelle
./installer_base_locale.sh          # une seule fois : crée la base vide et .env.local (mot de passe root MySQL demandé)
                                    # Ubuntu, si root MySQL n'a pas de mot de passe : SUDO=1 ./installer_base_locale.sh
./demarrer_backend.sh               # sauvegarde la base puis démarre l'API sur http://localhost:8080
```
Si `java -version` n'affiche pas 21, ajoutez avant le démarrage : `export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64`.

Le backend est prêt quand le terminal affiche `Started ApiApplication`.
Au **premier** démarrage, Flyway crée les tables et charge les données (une à deux minutes). Vérification :
```bash
curl http://localhost:8080/api/hello
curl -s http://localhost:8080/api/membres | python3 -c "import sys,json; print(len(json.load(sys.stdin)), 'membres')"   # 60 membres
```

## 4. Frontend (terminal 2)
```bash
cd MUTUELLE_FRONTEND
npm install
cp .env.example .env                # EXPO_PUBLIC_API_BASE_URL=http://localhost:8080
npm run web                         # ouvrir http://localhost:19006
```
**Sur téléphone (Expo Go)** : le téléphone et le PC sur le même Wi-Fi, puis
```bash
hostname -I                         # relever l'adresse IP du PC, ex. 192.168.1.20
echo "EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:8080" > .env
npx expo start --clear              # scanner le QR code avec Expo Go
```

## 5. Comptes de test
| Espace | Bouton | Identifiant | Mot de passe |
|---|---|---|---|
| Administration (Secrétaire générale) | Responsable | `secretaire_general@mutuelle.cm` | `MonMot2Passe!` |
| Tableau de bord, lecture seule (Président) | Responsable | `president@mutuelle.cm` | `MonMot2Passe!` |
| Espace membre | Membre | `bernabe.batchakui@univ-yaounde1.cm` (ou tout autre membre) | `MonMot2Passe!` |

## 6. Repartir de zéro
Pour retrouver les données d'origine, supprimez la base, recréez-la, puis relancez le backend :
```bash
mysql -u root -p -e "DROP DATABASE mutuelle_db_test;"
./installer_base_locale.sh && ./demarrer_backend.sh
```

## Problèmes fréquents
| Symptôme | Solution |
|---|---|
| `Unknown database` ou `Access denied` au démarrage | Relancer `./installer_base_locale.sh` (il remet à jour `.env.local`). |
| `Your password does not satisfy the current policy` | Ne pas modifier le mot de passe généré : il respecte déjà la politique MySQL. |
| Connexion impossible depuis l'application (« Service injoignable ») | Le backend n'est pas démarré, ou `.env` du frontend pointe vers une mauvaise adresse ; relancer `npx expo start --clear` après toute modification du `.env`. |
| Port 8080 ou 19006 déjà utilisé | Arrêter l'autre programme (`ss -ltnp | grep 8080`). |

Mise en ligne (Vercel, Render, Aiven) : [`DEPLOIEMENT.md`](DEPLOIEMENT.md).

Plus de détails : `MUTUELLE_FRONTEND/README.md`, `MUTUELLE_FRONTEND/docs/` (navigation, contrat API, recette).
