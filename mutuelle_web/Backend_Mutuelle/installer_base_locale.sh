#!/usr/bin/env bash
# Prépare la base MySQL locale d'un nouveau poste (à lancer UNE fois).
#  - crée la base vide « mutuelle_db_test » et l'utilisateur « mutuelle_test » ;
#  - écrit .env.local (ignoré par git) avec ces accès.
# Au premier démarrage, le backend (Flyway) crée les tables ET charge le jeu de données
# du projet (migrations V16 à V19 : 60 membres, 4 postes, épargnes, 37 prêts, exercice 2026).
#
# Usage : ./installer_base_locale.sh            (demande le mot de passe root de MySQL)
#         SUDO=1 ./installer_base_locale.sh     (Ubuntu/Debian : root MySQL via sudo)
set -euo pipefail
cd "$(dirname "$0")"

DB_NAME="${DB_NAME:-mutuelle_db_test}"
DB_USER="${DB_USER:-mutuelle_test}"
# Mot de passe aléatoire respectant la politique MySQL (majuscule, minuscule, chiffre, caractère spécial).
DB_PASSWORD="Mt$(openssl rand -hex 12)_Q7-"

SQL="CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
ALTER USER '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;"

echo "Création de la base ${DB_NAME} et de l'utilisateur ${DB_USER}…"
if [[ "${SUDO:-0}" == "1" ]]; then
  echo "$SQL" | sudo mysql
else
  echo "Mot de passe root de MySQL demandé :"
  echo "$SQL" | mysql -u root -p
fi

umask 077
cat > .env.local <<ENV
DB_HOST=localhost
DB_PORT=3306
DB_NAME=${DB_NAME}
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}
ENV
echo "OK : .env.local écrit. Lancez maintenant ./demarrer_backend.sh"
