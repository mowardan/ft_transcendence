
#!/bin/bash

set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

BACKUP_DIR="$HOME/goinfre/full-backups"
PG_BACKUP_DIR="$HOME/goinfre/postgres-backups"
GRAFANA_DIR="$HOME/monitoring-data/grafana"
PROMETHEUS_DIR="$HOME/monitoring-data/prometheus"

UPLOAD_VOLUME="ft_transcendence_uploaded_files"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
ARCHIVE="$BACKUP_DIR/full_backup_${TIMESTAMP}.tar.gz"
ARCHIVE_TMP="${ARCHIVE}.tmp"

STAGING=""
SERVICES_TO_RESTART=()
ARCHIVE_CREATED=0

cleanup() {
    local exit_code=$?

    trap - EXIT

    echo
    echo "Restoring stopped services..."

    # Restart services in reverse stopping order
    for ((i=${#SERVICES_TO_RESTART[@]}-1; i>=0; i--)); do
        service="${SERVICES_TO_RESTART[$i]}"

        if ! docker compose start "$service"; then
            echo "WARNING: Could not restart $service"
            exit_code=1
        fi
    done

    if [[ -n "$STAGING" ]]; then
        rm -rf -- "$STAGING"
    fi

    rm -f "$ARCHIVE_TMP"

    if [[ "$exit_code" -ne 0 ]]; then
        if [[ "$ARCHIVE_CREATED" -eq 1 ]]; then
            echo "Backup archive was created, but another operation failed."
        else
            echo "Backup failed."
        fi
    fi

    exit "$exit_code"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

cd "$PROJECT_DIR"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

echo "Checking required paths..."

for path in "$GRAFANA_DIR" "$PROMETHEUS_DIR" "$PG_BACKUP_DIR"; do
    if [[ ! -d "$path" ]]; then
        echo "Error: Directory not found: $path"
        exit 1
    fi
done

docker volume inspect "$UPLOAD_VOLUME" >/dev/null

STAGING="$(mktemp -d "$BACKUP_DIR/.staging.XXXXXX")"
chmod 700 "$STAGING"

echo "[$(date)] Starting full backup..."

for service in backend grafana prometheus; do
    container_id="$(docker compose ps -q "$service")"

    if [[ -n "$container_id" ]] &&
       [[ "$(docker inspect -f '{{.State.Running}}' "$container_id")" == "true" ]]; then

        echo "Stopping $service..."

        SERVICES_TO_RESTART+=("$service")
        docker compose stop "$service"
    fi
done

echo "Backing up PostgreSQL database..."

bash "$SCRIPT_DIR/postgres_backup.sh"

LATEST_PG_BACKUP="$(
    find "$PG_BACKUP_DIR" -maxdepth 1 -type f \
        -name 'backup_*.sql' \
        -printf '%T@ %p\n' |
        sort -nr |
        head -n 1 |
        cut -d' ' -f2-
)"

if [[ -z "$LATEST_PG_BACKUP" || ! -s "$LATEST_PG_BACKUP" ]]; then
    echo "Error: PostgreSQL database backup is missing or empty."
    exit 1
fi

cp "$LATEST_PG_BACKUP" "$STAGING/postgres.sql"

echo "Backing up PostgreSQL global objects..."

docker compose exec -T pg sh -c \
    'pg_dumpall -U "$POSTGRES_USER" --globals-only' \
    > "$STAGING/postgres_globals.sql"

if [[ ! -s "$STAGING/postgres_globals.sql" ]]; then
    echo "Error: PostgreSQL globals backup is empty."
    exit 1
fi

echo "Backing up Grafana..."

docker run --rm \
    --volume "$GRAFANA_DIR:/source:ro" \
    alpine:3.21 \
    tar -C /source -czf - . \
    > "$STAGING/grafana_data.tar.gz"

echo "Backing up Prometheus..."

tar -czf "$STAGING/prometheus_data.tar.gz" \
    -C "$PROMETHEUS_DIR" .

echo "Backing up uploaded files volume..."

docker run --rm \
    --volume "$UPLOAD_VOLUME:/source:ro" \
    alpine:3.21 \
    tar -C /source -czf - . \
    > "$STAGING/uploaded_files.tar.gz"

if [[ ! -s "$STAGING/uploaded_files.tar.gz" ]]; then
    echo "Error: Uploaded files backup is empty."
    exit 1
fi

echo "Backing up project files..."

tar -czf "$STAGING/project_config.tar.gz" \
    --exclude='./.git' \
    --exclude='*/node_modules' \
    --exclude='./node_modules' \
    --exclude='./dist' \
    --exclude='./dist-ssr' \
    --exclude='./src/backend/authentication/uploads' \
    --exclude='./logs' \
    -C "$PROJECT_DIR" .

cat > "$STAGING/README.txt" <<EOF
Full Backup
===========

Created: $(date)
Project: ft_transcendence

Contents:
- postgres.sql
- postgres_globals.sql
- grafana_data.tar.gz
- prometheus_data.tar.gz
- uploaded_files.tar.gz
- project_config.tar.gz

WARNING:
The project configuration archive includes .env
and may contain passwords and credentials.

Keep this backup private.
EOF

echo "Creating final archive..."

tar -czf "$ARCHIVE_TMP" -C "$STAGING" .

chmod 600 "$ARCHIVE_TMP"
mv "$ARCHIVE_TMP" "$ARCHIVE"

ARCHIVE_CREATED=1

echo "Full backup created: $ARCHIVE"

mapfile -t BACKUPS < <(
    find "$BACKUP_DIR" -maxdepth 1 -type f \
        -name 'full_backup_*.tar.gz' |
        sort -r
)

for ((i = 7; i < ${#BACKUPS[@]}; i++)); do
    rm -- "${BACKUPS[$i]}"
    echo "Removed old backup: ${BACKUPS[$i]}"
done

echo "[$(date)] Full backup completed successfully."
