#!/usr/bin/env bash
set -euo pipefail

ACTION="${1:-backup}"
BACKUP_DIR="${2:-backups}"

if [[ "$ACTION" == "backup" ]]; then
  mkdir -p "$BACKUP_DIR"
fi

if [[ -f .env ]]; then
  set -a
  source .env
  set +a
fi

DB_NAME="${DB_NAME:-mutuelle_db}"
DB_USER="${DB_USER:-mutuelle_user}"
DB_PASSWORD="${DB_PASSWORD:-}"
CONTAINER="${DB_CONTAINER:-mutuelle-db}"

if [[ "$ACTION" == "backup" ]]; then
  FILE="$BACKUP_DIR/mutuelle_db_$(date +%Y%m%d_%H%M%S).sql"
  docker exec "$CONTAINER" mysqldump -u"$DB_USER" -p"$DB_PASSWORD" --single-transaction --routines --triggers "$DB_NAME" > "$FILE"
  echo "Sauvegarde créée: $FILE"
elif [[ "$ACTION" == "restore" ]]; then
  SQL_FILE="${BACKUP_DIR:-}"
  if [[ -z "$SQL_FILE" || ! -f "$SQL_FILE" ]]; then
    echo "Usage: ./backup_database.sh restore chemin/fichier.sql"
    exit 1
  fi
  docker exec -i "$CONTAINER" mysql -u"$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" < "$SQL_FILE"
  echo "Sauvegarde restaurée: $SQL_FILE"
else
  echo "Action invalide: backup ou restore"
  exit 1
fi
