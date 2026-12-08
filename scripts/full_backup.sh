
#!/bin/bash

set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKUP_DIR="$HOME/goinfre/full-backups"
PG_BACKUP_DIR="$HOME/goinfre/postgres-backups"

GRAFANA_VOLUME="ft_transcendence_grafana_data"
PROMETHEUS_VOLUME="ft_transcendence_prometheus_data"
UPLOAD_VOLUME="ft_transcendence_uploaded_files"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
ARCHIVE="$BACKUP_DIR/full_backup_${TIMESTAMP}.tar.gz"
TEMP_ARCHIVE="${ARCHIVE}.tmp"
STAGING=""
SERVICES_TO_RESTART=()

cleanup() {
    local exit_code=$?
    trap - EXIT

    for ((i=${#SERVICES_TO_RESTART[@]}-1; i>=0; i--)); do
        docker compose start "${SERVICES_TO_RESTART[$i]}" || exit_code=1
    done

    [[ -n "$STAGING" ]] && rm -rf -- "$STAGING"
    rm -f -- "$TEMP_ARCHIVE"

    if [[ $exit_code -ne 0 ]]; then
        echo "Backup failed."
    fi

    exit "$exit_code"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

cd "$PROJECT_DIR"
export COMPOSE_PROJECT_NAME=ft_transcendence

# Verify Docker daemon access.
if ! docker info >/dev/null 2>&1; then
    echo "Error: Cannot connect to Docker daemon."
    exit 1
fi

mkdir -p "$BACKUP_DIR" "$PG_BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

# Stop services that write to the data being copied.
for service in backend grafana prometheus; do
    container_id="$(docker compose ps -q "$service")"

    if [[ -n "$container_id" ]] &&
       [[ "$(docker inspect -f '{{.State.Running}}' "$container_id")" == "true" ]]; then
        echo "Stopping $service..."
        docker compose stop "$service"
        SERVICES_TO_RESTART+=("$service")
    fi
done

# Verify required Docker volumes before building the final archive.
docker volume inspect "$GRAFANA_VOLUME" >/dev/null
docker volume inspect "$PROMETHEUS_VOLUME" >/dev/null
docker volume inspect "$UPLOAD_VOLUME" >/dev/null

STAGING="$(mktemp -d "$BACKUP_DIR/.staging.XXXXXX")"
chmod 700 "$STAGING"

echo "[$(date)] Starting full backup..."

# PostgreSQL database and global objects.
bash "$SCRIPT_DIR/postgres_backup.sh"

LATEST_PG_BACKUP="$(find "$PG_BACKUP_DIR" -maxdepth 1 -type f -name 'backup_*.sql' -printf '%T@ %p\n' | sort -nr | head -n 1 | cut -d' ' -f2-)"

if [[ -z "$LATEST_PG_BACKUP" || ! -s "$LATEST_PG_BACKUP" ]]; then
    echo "Error: PostgreSQL backup is missing or empty."
    exit 1
fi

cp "$LATEST_PG_BACKUP" "$STAGING/postgres.sql"

docker compose exec -T pg sh -c \
    'pg_dumpall -U "$POSTGRES_USER" --globals-only' \
    > "$STAGING/postgres_globals.sql"

if [[ ! -s "$STAGING/postgres_globals.sql" ]]; then
    echo "Error: PostgreSQL globals backup is empty."
    exit 1
fi

# Grafana, Prometheus, and uploaded files.
echo "Backing up Grafana..."

docker run --rm --volume "$GRAFANA_VOLUME:/source:ro" alpine:3.21 \
    tar -C /source -czf - . > "$STAGING/grafana_data.tar.gz"

echo "Backing up Prometheus..."

docker run --rm --volume "$PROMETHEUS_VOLUME:/source:ro" alpine:3.21 \
    tar -C /source -czf - . > "$STAGING/prometheus_data.tar.gz"

echo "Backing up uploaded files..."

docker run --rm --volume "$UPLOAD_VOLUME:/source:ro" alpine:3.21 \
    tar -C /source -czf - . > "$STAGING/uploaded_files.tar.gz"

if [[ ! -s "$STAGING/grafana_data.tar.gz" ]]; then
    echo "Error: Grafana backup is empty."
    exit 1
fi

if [[ ! -s "$STAGING/prometheus_data.tar.gz" ]]; then
    echo "Error: Prometheus backup is empty."
    exit 1
fi

if [[ ! -s "$STAGING/uploaded_files.tar.gz" ]]; then
    echo "Error: Uploaded files backup is empty."
    exit 1
fi

# Project files.
echo "Backing up project files..."

tar -czf "$STAGING/project_config.tar.gz" \
    --exclude='./.git' \
    --exclude='./node_modules' \
    --exclude='./src/backend/node_modules' \
    --exclude='./src/frontend/node_modules' \
    --exclude='./dist' \
    --exclude='./runtime-secrets' \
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

WARNING: The project archive includes .env and may contain secrets.
Keep this backup private.
EOF

echo "Creating final archive..."

tar -czf "$TEMP_ARCHIVE" -C "$STAGING" .
chmod 600 "$TEMP_ARCHIVE"
mv "$TEMP_ARCHIVE" "$ARCHIVE"

echo "Full backup created: $ARCHIVE"

# Keep the seven newest full backups.
mapfile -t backups < <(
    find "$BACKUP_DIR" -maxdepth 1 -type f \
        -name 'full_backup_*.tar.gz' \
        -printf '%T@ %p\n' |
    sort -nr |
    cut -d' ' -f2-
)

for ((i = 7; i < ${#backups[@]}; i++)); do
    rm -f -- "${backups[$i]}"
done

echo "[$(date)] Full backup completed successfully."
