#!/bin/bash

set -Eeuo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

BACKUP_DIR="$HOME/goinfre/postgres-backups"

cd "$PROJECT_DIR"
mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="$BACKUP_DIR/backup_${TIMESTAMP}.sql"
TEMP_FILE="${BACKUP_FILE}.tmp"

cleanup() {
    rm -f "$TEMP_FILE"
}
trap cleanup EXIT

echo "[$(date)] Starting PostgreSQL backup..."

docker compose exec -T pg sh -c \
    'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
    > "$TEMP_FILE"

if [[ ! -s "$TEMP_FILE" ]]; then
    echo "Error: Backup file is empty."
    exit 1
fi

mv "$TEMP_FILE" "$BACKUP_FILE"

echo "Backup created: $BACKUP_FILE"

mapfile -t BACKUPS < <(
    find "$BACKUP_DIR" -maxdepth 1 -type f \
        -name 'backup_*.sql' | sort -r
)

for ((i = 7; i < ${#BACKUPS[@]}; i++)); do
    rm -- "${BACKUPS[$i]}"
    echo "Removed old backup: ${BACKUPS[$i]}"
done

echo "[$(date)] Backup completed successfully."     