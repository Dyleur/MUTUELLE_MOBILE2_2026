#!/usr/bin/env bash
# Démarre le backend sur la base indiquée dans .env.local (jamais committé, jamais affiché).
# Fait d'abord une sauvegarde de la base (mysqldump) dans ../../backups/.
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -f .env.local ]]; then
  cat > .env.local <<'TPL'
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mutuelle_db_test
DB_USER=mutuelle_test
DB_PASSWORD=
TPL
  chmod 600 .env.local
  echo "Fichier .env.local créé : renseignez DB_NAME, DB_USER et DB_PASSWORD, puis relancez ce script."
  echo "(Nouveau poste : ./installer_base_locale.sh crée la base et remplit .env.local automatiquement.)"
  exit 1
fi
set -a; source .env.local; set +a
if [[ -z "${DB_PASSWORD:-}" ]]; then echo "DB_PASSWORD est vide dans .env.local."; exit 1; fi
mkdir -p ../../backups
DUMP="../../backups/${DB_NAME}_$(date +%Y%m%d_%H%M%S).sql"
if MYSQL_PWD="$DB_PASSWORD" mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" --single-transaction --no-tablespaces "$DB_NAME" > "$DUMP" 2> "$DUMP.err"; then
  rm -f "$DUMP.err"
  echo "Sauvegarde : $DUMP ($(wc -c < "$DUMP") octets)"
else
  echo "Sauvegarde impossible : $(cat "$DUMP.err")"
  rm -f "$DUMP" "$DUMP.err"
  echo "Vérifiez .env.local (base, utilisateur, mot de passe). Nouveau poste : lancez d'abord ./installer_base_locale.sh"
  exit 1
fi
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
exec ./mvnw spring-boot:run
