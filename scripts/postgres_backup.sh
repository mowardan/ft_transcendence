#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKUP_DIR="$HOME/goinfre/postgres-backups"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="$BACKUP_DIR/backup_${TIMESTAMP}.sql"
TEMP_FILE="${BACKUP_FILE}.tmp"

cleanup() {
    rm -f "$TEMP_FILE"
}
trap cleanup EXIT

cd "$PROJECT_DIR"
export COMPOSE_PROJECT_NAME=ft_transcendence
mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting PostgreSQL backup..."

echo "Waiting for PostgreSQL..."

until docker compose exec -T pg sh -c \
    'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > /dev/null 2>&1; do
    sleep 1
done

echo "PostgreSQL is ready."

docker compose exec -T pg sh -c \
    'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$TEMP_FILE"

if [[ ! -s "$TEMP_FILE" ]]; then
    echo "Error: PostgreSQL backup is empty."
    exit 1
fi

mv "$TEMP_FILE" "$BACKUP_FILE"
chmod 600 "$BACKUP_FILE"
echo "Backup created: $BACKUP_FILE"

# Keep the seven newest PostgreSQL backups.
mapfile -t backups < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'backup_*.sql' -printf '%T@ %p\n' | sort -nr | cut -d' ' -f2-)
for ((i = 7; i < ${#backups[@]}; i++)); do
    rm -f -- "${backups[$i]}"
done

echo "[$(date)] PostgreSQL backup completed successfully."