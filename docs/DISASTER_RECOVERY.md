**# Disaster Recovery (DR) Plan for ft_transcendence**



This document reflects the actual repository state in [docker-compose.yml]\(../docker-compose.yml), [scripts/backup.sh]\(../scripts/backup.sh), [src/backend/authentication/config/config.js]\(../src/backend/authentication/config/config.js), [src/backend/authentication/.env.example]\(../src/backend/authentication/.env.example), and [.gitignore]\(../.gitignore).



\> This project does not include a production-grade DR platform or a replicated database. The backup strategy currently consists of a PostgreSQL logical dump handled by a shell script and stored on the host under the local \`goinfre\` directory.



**---**



**## 1. Current infrastructure**



**### Docker services**



The Compose stack is defined in [docker-compose.yml]\(../docker-compose.yml) and currently includes:



\- \`nginx\`: builds from \`./nginx\`, exposes port \`5400:80\`, attaches to \`secure_network\`.

\- \`pg\`: runs \`postgres:latest\`, uses \`env_file: ./src/backend/authentication/.env\`.

\- \`backend\`: builds from \`./src\`, uses the same env file, depends on \`pg\` health check, exposes application port \`BACKEND_PORT\` (default \`8081\`).

\- \`frontend\`: builds from project root and connects to the same Docker network.



The application uses a bridge network named \`secure_network\` and a Docker volume named \`uploaded_files\` for backend file uploads.



**### PostgreSQL data storage**



The database container mounts its data directory from the host path:



\`\`\`yaml

volumes:

&#x20; \- ${HOME}/goinfre/postgres-data:/var/lib/postgresql/18/docker

\`\`\`



This means the actual database data is not stored in a named Docker volume. It is stored on the host at the local path \`$HOME/goinfre/postgres-data\`.



**### Environment variables**



The database connection is configured from [src/backend/authentication/config/config.js]\(../src/backend/authentication/config/config.js):



\`\`\`js

username: process.env.POSTGRES_USER,

password: process.env.POSTGRES_PASSWORD,

database: process.env.POSTGRES_DB,

host: process.env.DB_HOST,

dialect: process.env.DB_DIALECT,

port: process.env.DB_PORT,

\`\`\`



The project expects environment values such as:



\- \`POSTGRES_USER\`

\- \`POSTGRES_PASSWORD\`

\- \`POSTGRES_DB\`

\- \`DB_HOST\`

\- \`DB_DIALECT\`

\- \`DB_PORT\`

\- additional application secrets such as \`JWT_SECRET_KEY\`, \`SMTP\_\*\`, and Google/OAuth-related variables



These values are expected to be supplied through the local \`.env\` file at \`src/backend/authentication/.env\`, as shown in [src/backend/authentication/.env.example]\(../src/backend/authentication/.env.example). The \`.env\` file is intentionally excluded from Git via [.gitignore]\(../.gitignore).



**### Backup storage path**



The current backup script writes backups to:



\`\`\`bash

$HOME/goinfre/postgres-backups

\`\`\`



In other words, the backups are stored on the same host filesystem as the PostgreSQL data directory, not in a separate external object store or remote vault.



**### Cron and scheduling**



There is no cron job or crontab file for database backups inside this repository. The GitHub Actions workflow in [.github/workflows/auth-tests.yaml]\(../.github/workflows/auth-tests.yaml) uses a cron schedule, but it is for CI authentication tests only and not for production DB backups.



A scheduled backup may still be configured on the host machine as a user crontab or another system-level scheduler outside the repository. That configuration is separate from repository-managed files and must be verified independently on the deployment host. The absence of a committed crontab does not prove that automated backups are not running; it only proves they are not defined in this repo.



**---**



**## 2. Current backup strategy**



**### How PostgreSQL backups are created**



The real backup logic lives in [scripts/backup.sh]\(../scripts/backup.sh):



\`\`\`bash

TIMESTAMP="$(date +%Y%m%d\_%H%M%S)"

BACKUP_FILE="$BACKUP_DIR/backup\_${TIMESTAMP}.sql"

TEMP_FILE="${BACKUP_FILE}.tmp"

\`\`\`



Then it runs:



\`\`\`bash

docker compose exec -T pg sh -c \\

&#x20;   'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \\

&#x20;   \> "$TEMP_FILE"

\`\`\`



This is a logical SQL dump generated from inside the \`pg\` container using \`pg_dump\`. It is not a filesystem-level snapshot and it is not point-in-time recovery.



**### Current backup format**



The output file is a plain SQL dump:



\- file extension: \`.sql\`

\- generated with \`pg_dump\`

\- contains schema and data statements

\- can be restored by \`psql\`



The script validates the dump by checking that the temporary file is non-empty before moving it into place.



**### Where backups are stored**



The script creates the directory if it does not exist:



\`\`\`bash

BACKUP_DIR="$HOME/goinfre/postgres-backups"

mkdir -p "$BACKUP_DIR"

\`\`\`



The resulting path is similar to:



\`\`\`bash

$HOME/goinfre/postgres-backups/backup_20261106_140000.sql

\`\`\`



**### How timestamped names work**



The name is generated with:



\`\`\`bash

date +%Y%m%d\_%H%M%S

\`\`\`



Example:



\`\`\`bash

backup_20261106_140000.sql

\`\`\`



This gives a sortable timestamp, making it easy to identify the newest backup by file name date/time.



**### Retention policy**



The script keeps only the newest 7 backup files:



\`\`\`bash

mapfile -t BACKUPS < <(

&#x20;   find "$BACKUP_DIR" -maxdepth 1 -type f \\

&#x20;       -name 'backup\_\*.sql' | sort -r

)



for ((i = 7; i < ${#BACKUPS[@]}; i++)); do

&#x20;   rm -- "${BACKUPS[$i]}"

&#x20;   echo "Removed old backup: ${BACKUPS[$i]}"



done

\`\`\`



This means:



\- the newest 7 dumps are retained

\- older backup files are removed automatically

\- the script does not keep a longer retention window

\- if a backup is missed or deleted, there may be fewer than 7 available copies



**### How automated backups are scheduled**



The repository does not contain a cron entry for the backup script, but that does not mean the host is not running a cron job externally.



The current status is:



\- [scripts/backup.sh]\(../scripts/backup.sh) exists

\- no backup schedule is committed in the repo

\- no \`crontab\` file is present here

\- GitHub Actions cron usage is for testing only, not production backups

\- a host user crontab or other system scheduler may still call the script outside Git



The current schedule must therefore be treated as host-level configuration that requires operational verification on the deployment machine, not as a repository guarantee.



**### How to verify that a backup was created successfully**



The script itself performs the main validation:



\`\`\`bash

if [[ ! -s "$TEMP_FILE" ]]; then

&#x20;   echo "Error: Backup file is empty."

&#x20;   exit 1

fi

\`\`\`



It then prints:



\`\`\`bash

echo "Backup created: $BACKUP_FILE"

echo "[$(date)] Backup completed successfully."

\`\`\`



Manual verification commands:



\`\`\`bash

ls -lh "$HOME/goinfre/postgres-backups"

ls -1t "$HOME/goinfre/postgres-backups"/backup\_\*.sql | head

\`\`\`



To check that the SQL file is a valid dump and not zero bytes:



\`\`\`bash

ls -lh "$HOME/goinfre/postgres-backups/backup_20261106_140000.sql"

head -n 20 "$HOME/goinfre/postgres-backups/backup_20261106_140000.sql"

\`\`\`



If the file is empty, or the script exits with an error, the backup should be treated as failed.



**### Current limitations of storing backups in Goinfre**



\`$HOME/goinfre\` is a local working area, not a durable off-host backup target. In practice, this means:



\- it is not a separate backup vault

\- it can disappear if the environment is recreated or cleaned

\- it is vulnerable to local disk issues or host-level resets

\- it is not a disaster-recovery-grade storage location by itself



This is acceptable only as a short-term working copy, not as the only recovery location.



**---**



**## 3. Database restoration procedures**



\> Warning: restoring a backup into a live production database is destructive. It replaces existing data and can interrupt the application until the restore completes. Only do this after confirming the backup is valid and you are intentionally restoring to the target database.



**### 3.1 Load environment variables**



If the \`.env\` file follows standard shell-style assignment syntax, the most reliable approach is to source it explicitly in Bash before running restore commands. This is safer than \`grep\`/\`cut\` when values are quoted or contain special characters.



\`\`\`bash

set -a

. src/backend/authentication/.env

set +a

\`\`\`



This loads the environment variables used by the application and restore commands. If the file is not shell-safe, use the actual values from the host environment instead of parsing the file with \`grep\`/\`cut\`.



\> This method assumes the file contains standard shell assignments such as \`NAME=value\` and is not a secret manager output format.



**### 3.2 List available backups**



\`\`\`bash

ls -1t "$HOME/goinfre/postgres-backups"/backup\_\*.sql

\`\`\`



This lists the newest backups first. If there are no files, no SQL dump is currently available.



**### 3.3 Identify the backup to restore**



\`\`\`bash

BACKUP_FILE="$HOME/goinfre/postgres-backups/backup_20261106_140000.sql"

ls -lh "$BACKUP_FILE"

head -n 5 "$BACKUP_FILE"

\`\`\`



This confirms the target dump exists and looks like a PostgreSQL SQL export.



**### 3.4 Restore to a temporary test database**



This is the safest way to validate a backup before touching production. Restore the dump into a sacrificial test database first, confirm the schema and critical data are present, and only proceed with a production replacement if the validation passes.



Use a unique temporary name instead of a fixed database name such as \`restore_test\`, so repeated validation attempts do not fail because the database already exists.



\`\`\`bash

TEST_DB="restore_test\_$(date +%Y%m%d\_%H%M%S)"



\# If you intentionally reuse a test database name, confirm it is disposable first.

docker compose exec -T pg createdb -U "$POSTGRES_USER" "$TEST_DB"

docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$TEST_DB" < "$BACKUP_FILE"

\`\`\`



What this does:



\- \`createdb\` creates a new test database separate from the live one

\- \`psql -v ON_ERROR_STOP=1\` stops immediately on the first SQL error

\- a timestamped name avoids the collision problem of reusing a fixed test database name

\- it avoids changing the production database while the backup is being validated



If the temporary restore fails, stop the process and investigate the backup before any production replacement is attempted.



**### 3.5 Verify the restored tables and data**



List tables in the restored database:



\`\`\`bash

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$TEST_DB" -c "\dt"

\`\`\`



Check how many public tables exist:



\`\`\`bash

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$TEST_DB" -c "SELECT count(\*) FROM information_schema.tables WHERE table_schema='public';"

\`\`\`



Validate a known application table and an important query result:



\`\`\`bash

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$TEST_DB" -c "SELECT \* FROM your_table_name LIMIT 10;"

\`\`\`



Replace \`your_table_name\` with an actual table from the application. A restore is considered usable only if:



\- the schema loads without SQL errors

\- expected application tables are present

\- key business records or application defaults are present in the expected tables

\- the restore passes a manual sanity check for critical data



Do not assume the backup is valid just because the SQL file exists.



**### 3.6 Restore the production database safely**

> Warning: This is a destructive replacement of the current production database. It removes the active production data and interrupts application access during recovery. Only proceed after the selected backup has been restored and validated in a temporary database, and after a fresh snapshot of the current production database has also been validated.

Stop application traffic and write-capable services **before** creating the production snapshot. This prevents new application writes from occurring between the snapshot and the production replacement. For this project, stop the backend and Nginx temporarily:

```bash
docker compose stop backend nginx
```

Keep PostgreSQL running so that the snapshot and restore operations can be performed.

Set the production database and snapshot paths. Use a temporary file while creating the snapshot so an incomplete dump is not mistaken for a completed snapshot:

```bash
set -Eeuo pipefail

PROD_DB="$POSTGRES_DB"
BACKUP_DIR="$HOME/goinfre/postgres-backups"
SNAPSHOT_TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
PROD_SNAPSHOT_FILE="$BACKUP_DIR/pre_restore_${SNAPSHOT_TIMESTAMP}_prod.sql"
PROD_SNAPSHOT_TEMP="${PROD_SNAPSHOT_FILE}.tmp"
SNAPSHOT_TEST_DB="pre_restore_check_${SNAPSHOT_TIMESTAMP}"

mkdir -p "$BACKUP_DIR"

if ! docker compose exec -T pg pg_dump -U "$POSTGRES_USER" -d "$PROD_DB" > "$PROD_SNAPSHOT_TEMP"; then
    echo "ERROR: Production snapshot command failed. Do not continue."
    rm -f "$PROD_SNAPSHOT_TEMP"
    exit 1
fi

if [[ ! -s "$PROD_SNAPSHOT_TEMP" ]]; then
    echo "ERROR: Production snapshot is empty. Do not continue."
    rm -f "$PROD_SNAPSHOT_TEMP"
    exit 1
fi

mv "$PROD_SNAPSHOT_TEMP" "$PROD_SNAPSHOT_FILE"
```

A non-empty file alone does not prove that a dump can be restored. Validate the snapshot by restoring it into a uniquely named temporary database and stopping on the first SQL error:

```bash
docker compose exec -T pg createdb -U "$POSTGRES_USER" "$SNAPSHOT_TEST_DB"
docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$SNAPSHOT_TEST_DB" < "$PROD_SNAPSHOT_FILE"
docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$SNAPSHOT_TEST_DB" -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';"
```

If any command fails, stop here. Do not run `dropdb` against production. Keep the production database unchanged, investigate the snapshot, and retain the snapshot file for diagnosis. The temporary database should be checked for the expected application tables and important records, not just a successful SQL exit status.

Only after the selected restore backup and the pre-restore snapshot have both passed temporary-database validation should the production replacement begin. Set `BACKUP_FILE` explicitly in this section so the procedure also works when commands are run in a fresh shell. Replace the example filename with the exact backup that was successfully validated in the temporary database:

```bash
BACKUP_FILE="$HOME/goinfre/postgres-backups/backup_YYYYMMDD_HHMMSS.sql"
PROD_DB="$POSTGRES_DB"

if [[ ! -f "$BACKUP_FILE" || ! -s "$BACKUP_FILE" ]]; then
    echo "ERROR: Selected restore backup is missing or empty. Do not continue."
    exit 1
fi

docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$PROD_DB' AND pid <> pg_backend_pid();"

# DESTRUCTIVE: This permanently removes the live production database.
docker compose exec -T pg dropdb -U "$POSTGRES_USER" --if-exists "$PROD_DB"
docker compose exec -T pg createdb -U "$POSTGRES_USER" "$PROD_DB"
docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$PROD_DB" < "$BACKUP_FILE"
```

This sequence:

1. Stops application traffic and write-capable services.
2. Creates a fresh snapshot of the current production database.
3. Validates that snapshot by restoring it into a temporary database.
4. Terminates any remaining connections to the production database.
5. Drops and recreates the production database.
6. Imports the selected backup with `ON_ERROR_STOP=1`.

This is a full data restore from a logical dump. It can discard data written after the selected backup was created. Keep the application services stopped until production validation is complete.

**### Rollback if the production restore fails**

If the production restore fails after `dropdb`, do not restart the application or continue normal recovery. The pre-restore snapshot is the recovery point for returning the database to the state captured immediately before the production replacement.

Use the exact `PROD_SNAPSHOT_FILE` path recorded during section 3.6. First confirm that the file exists and is non-empty:

```bash
PROD_DB="$POSTGRES_DB"
PROD_SNAPSHOT_FILE="$HOME/goinfre/postgres-backups/pre_restore_YYYYMMDD_HHMMSS_prod.sql"
ROLLBACK_TEST_DB="rollback_check_$(date +%Y%m%d_%H%M%S)"

if [[ ! -s "$PROD_SNAPSHOT_FILE" ]]; then
    echo "ERROR: Pre-restore snapshot is missing or empty. Do not run rollback."
    exit 1
fi
```

The snapshot must also have passed the temporary restore validation described in section 3.6. If that validation was not completed successfully, validate it now before replacing production:

```bash
docker compose exec -T pg createdb -U "$POSTGRES_USER" "$ROLLBACK_TEST_DB"
docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$ROLLBACK_TEST_DB" < "$PROD_SNAPSHOT_FILE"
docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$ROLLBACK_TEST_DB" -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';"
```

If any validation command fails, stop. Do not drop or recreate the production database. If validation succeeds and rollback is necessary, restore the snapshot:

```bash
# DESTRUCTIVE: This removes the failed production database before restoring the snapshot.
docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$PROD_DB' AND pid <> pg_backend_pid();"
docker compose exec -T pg dropdb -U "$POSTGRES_USER" --if-exists "$PROD_DB"
docker compose exec -T pg createdb -U "$POSTGRES_USER" "$PROD_DB"
docker compose exec -T pg psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$PROD_DB" < "$PROD_SNAPSHOT_FILE"
```

This rollback restores the database to the state captured in the pre-restore snapshot, provided the snapshot is valid and the restore completes successfully. Keep application services stopped until production verification is complete.

**### Optional cleanup of temporary validation databases**

After recovery has been verified and the temporary databases are no longer needed, an operator may remove them individually. First confirm the exact database names and verify that each one is a disposable validation database. Never use a wildcard or an unchecked variable, and never run these commands against `POSTGRES_DB` or another production database.

```bash
# Replace each placeholder with the exact temporary database name recorded earlier.
# Do not copy these placeholder names literally.
TEST_DB="restore_test_YYYYMMDD_HHMMSS"
SNAPSHOT_TEST_DB="pre_restore_check_YYYYMMDD_HHMMSS"
ROLLBACK_TEST_DB="rollback_check_YYYYMMDD_HHMMSS" # only if rollback validation was performed

# Optional: run only for databases you have confirmed are disposable test databases.
docker compose exec -T pg dropdb -U "$POSTGRES_USER" --if-exists "$TEST_DB"
docker compose exec -T pg dropdb -U "$POSTGRES_USER" --if-exists "$SNAPSHOT_TEST_DB"
# Run this separately only if the rollback test database exists:
docker compose exec -T pg dropdb -U "$POSTGRES_USER" --if-exists "$ROLLBACK_TEST_DB"
```

Do not run a cleanup command if the variable is unset, points to a production database, or the test database still contains information needed for investigation. Temporary database cleanup is an explicit operator action, not an automatic part of the restore procedure.

**### 3.7 Verify production recovery after restore**



After the restore, validate the production database before turning the app back on:



\`\`\`bash

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$PROD_DB" -c "\dt"

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$PROD_DB" -c "SELECT count(\*) FROM information_schema.tables WHERE table_schema='public';"

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$PROD_DB" -c "SELECT \* FROM your_table_name LIMIT 10;"

\`\`\`



Replace \`your_table_name\` with a critical application table. The production restore is not complete until both the schema and important data are confirmed to exist.



Then bring the application back using Docker Compose:

```bash
docker compose up -d --build
```

Verify Nginx and the backend separately. The Nginx check confirms that the HTTP entry point responds; it does not, by itself, prove that the backend is ready:

```bash
curl -f http://localhost:5400/
```

The backend port is not published to the host, so do not use `localhost:8081` from the host. Check the backend readiness endpoint from inside the backend container using Node.js, which is already part of the backend runtime:

```bash
docker compose exec -T backend node -e 'const http = require("http"); const port = Number(process.env.BACKEND_PORT || 8081); const req = http.get({ host: "127.0.0.1", port, path: "/health/ready" }, res => { process.exit(res.statusCode === 200 ? 0 : 1); }); req.on("error", () => process.exit(1));'
```

Both checks must succeed before declaring full application recovery complete. A successful database restore, a responding Nginx endpoint, and a ready backend are separate conditions.



**---**



**## 4. Disaster scenarios and recovery procedures**



**### Scenario 1: PostgreSQL container failure**



**#### Symptoms**



\- \`docker compose ps\` shows \`pg\` as exited or restarting

\- backend logs show connection failures to PostgreSQL

\- the project cannot authenticate or query data

\- \`pg_isready\` fails inside the container



**#### Diagnose**



\`\`\`bash

docker compose ps



docker compose logs pg



docker compose exec -T pg pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"

\`\`\`



**#### Recovery**



\`\`\`bash

docker compose up -d pg

\`\`\`



If the data directory at \`$HOME/goinfre/postgres-data\` is intact, the database should restart with the existing data. If the directory is missing or damaged, restore from the most recent valid SQL dump.



**#### Verify recovery**



\`\`\`bash

docker compose ps pg

docker compose exec -T pg pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt"

\`\`\`



**---**



**### Scenario 2: Backend container failure**



**#### Symptoms**



\- frontend loads but API requests fail

\- \`docker compose ps\` shows \`backend\` as exited or unhealthy

\- the service is not responding through the front-end path



**#### Diagnose**



\`\`\`bash

docker compose ps backend

docker compose logs backend

docker compose exec -T backend sh -lc 'curl -f http\://localhost:8081/health/ready'

\`\`\`



The backend port \`8081\` is not published to the host in [docker-compose.yml]\(../docker-compose.yml), so a host check to \`localhost:8081\` is not the primary validation path. The safer external check is the nginx endpoint:



\`\`\`bash

curl -I http\://localhost:5400

\`\`\`



**#### Recovery**



\`\`\`bash

docker compose up -d --no-deps backend

\`\`\`



If the daemon is still healthy but the service has stale state, restart just that container:



\`\`\`bash

docker compose restart backend

\`\`\`



**#### Verify recovery**



\`\`\`bash

docker compose ps backend

docker compose exec -T backend sh -lc 'curl -f http\://localhost:8081/health/ready'

curl -I http\://localhost:5400

\`\`\`



**---**



**### Scenario 3: Accidental database data deletion**



**#### Symptoms**



\- an expected record or table is missing

\- app behavior changes unexpectedly after a bad migration or mistaken SQL command

\- manual checks show values are missing from the production DB



**#### Diagnose**



Check the current production database state and determine whether the loss is isolated or full.



\`\`\`bash

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT \* FROM your_table_name LIMIT 10;"

\`\`\`



Then compare with the newest valid backup:



\`\`\`bash

ls -1t "$HOME/goinfre/postgres-backups"/backup\_\*.sql | head

\`\`\`



**#### Recovery**



1\. Restore the backup to a temporary test database.

2\. Validate the expected data appears.

3\. Restore the selected backup to production if the data loss is confirmed.



**#### Verify recovery**



\`\`\`bash

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$PROD_DB" -c "SELECT count(\*) FROM your_table_name;"

\`\`\`



This confirms the expected number of rows is present again.



**---**



**### Scenario 4: Corrupted PostgreSQL data**



**#### Symptoms**



\- the database process remains up, but queries fail

\- the app starts throwing SQL errors

\- logs show corruption or invalid page or relation errors

\- the database may stop accepting commands



**#### Diagnose**



\`\`\`bash

docker compose logs pg

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT 1;"

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt"

\`\`\`



If the built-in database metadata is failing or the database is not healthy, treat the state as data corruption rather than an application bug.



**#### Recovery**



1\. Stop all application traffic to the database if possible.

2\. Verify whether the host data directory is still intact.

3\. If the data is corrupt but backup files are valid, restore the most recent valid SQL dump to a fresh database and then replace production with it.

4\. If the data directory is gone or unreadable, rebuild the container and restore from backup.



**#### Verify recovery**



\`\`\`bash

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$PROD_DB" -c "\dt"

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$PROD_DB" -c "SELECT count(\*) FROM information_schema.tables WHERE table_schema='public';"

\`\`\`



**---**



**### Scenario 5: Loss of the PostgreSQL data directory**



**#### Symptoms**



\- \`$HOME/goinfre/postgres-data\` is missing or empty

\- \`docker compose ps\` shows the database container in a failed or newly initialized state

\- app data is missing even though the Docker stack is running



**#### Diagnose**



\`\`\`bash

ls -ld "$HOME/goinfre/postgres-data"

ls -lh "$HOME/goinfre/postgres-data"

docker compose logs pg

\`\`\`



**#### Recovery**



1\. Confirm whether the latest backup exists.

2\. Restart the database container if the mount is recreated.

3\. Restore from the latest valid SQL dump into a fresh database.

4\. If data is not recoverable from local backup, the service must be rebuilt from the last known good backup or reconstructed manually.



**#### Verify recovery**



\`\`\`bash

docker compose up -d pg

docker compose exec -T pg pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"

docker compose exec -T pg psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt"

\`\`\`



**---**



**### Scenario 6: Loss of backup files**



**#### Symptoms**



\- \`backup\_\*.sql\` files are absent

\- \`ls\` on \`$HOME/goinfre/postgres-backups\` returns nothing

\- no valid recent dump is available for restore



**#### Diagnose**



\`\`\`bash

ls -lh "$HOME/goinfre/postgres-backups" || echo "backup directory missing"

find "$HOME/goinfre/postgres-backups" -maxdepth 1 -type f -name 'backup\_\*.sql' | sort

\`\`\`



**#### Recovery**



\- If the live database is still healthy, create a new backup immediately.

\- If the live database is damaged or missing, recovery is limited to the last backup available elsewhere or to manual reconstruction.

\- If the backup directory is permanently lost, there is no SQL-dump fallback until a new backup is generated from a healthy source.



**#### Verify recovery**



\`\`\`bash

bash scripts/backup.sh

ls -1t "$HOME/goinfre/postgres-backups"/backup\_\*.sql | head

\`\`\`



**---**



**### Scenario 7: Full application restart after infrastructure failure**



**#### Symptoms**



\- all containers are stopped or unhealthy

\- nginx, backend, and frontend are not responding

\- host or Docker engine is recovered but the app stack remains down



**#### Diagnose**



\`\`\`bash

docker compose ps

docker compose logs --tail=200

\`\`\`



**#### Recovery**



Use the project’s Compose flow to rebuild the stack:



\`\`\`bash

docker compose up -d --build

\`\`\`



or:



\`\`\`bash

make up

\`\`\`



If PostgreSQL data is suspicious or the DB volume was lost, restore from backup before bringing the backend back online.



**#### Verify recovery**

```bash
docker compose ps

# Verify that the Nginx entry point responds.
curl -f http://localhost:5400/

# Verify backend readiness from inside the backend container.
docker compose exec -T backend node -e 'const http = require("http"); const port = Number(process.env.BACKEND_PORT || 8081); const req = http.get({ host: "127.0.0.1", port, path: "/health/ready" }, res => { process.exit(res.statusCode === 200 ? 0 : 1); }); req.on("error", () => process.exit(1));'
```

The Nginx request verifies that the external HTTP entry point responds. The separate backend request verifies that the backend readiness endpoint returns HTTP 200. Both checks, along with the expected healthy container states, must succeed before declaring full application recovery successful.



**---**



**## 5. Recovery objectives**



**### RPO (Recovery Point Objective)**



RPO is the maximum age of data the organization is willing to lose after a disaster.



For this project, the current backup strategy is a logical SQL dump created by \`pg_dump\` and stored under \`$HOME/goinfre/postgres-backups\`. The current value is an estimate, not a measured guarantee.



Actual RPO depends on:



\- the timestamp of the most recent successful backup

\- whether the backup script ran successfully at that time

\- whether the backup was valid and readable

\- whether any data was written after the last successful dump



If the script runs once per day, a realistic estimate is roughly 24 hours, but the actual RPO may be longer if the backup does not run or if it fails. This project does not provide point-in-time recovery, because the backup mechanism is a plain SQL dump rather than a WAL-based or physical backup stream. No PITR claim should be made from the current setup.



**### RTO (Recovery Time Objective)**



RTO is how long the service may be unavailable while recovering.



The current values are estimates, not measured guarantees. Actual RTO must be determined from real recovery exercises and will vary with database size, host health, and whether the backup is valid and accessible.



A realistic estimate for this repo, based on the current structure and local Docker deployment, is:



\- PostgreSQL-only recovery: 5-20 minutes if the database is still present and only needs restart or a small restore

\- restore from a valid SQL dump: 15-45 minutes, depending on database size and the time needed to validate the dump

\- full application restart after a host or Docker outage: 20-60 minutes, assuming the environment is still intact and the backup is available



This estimate assumes:



\- the Docker host is still available

\- the backup file is intact and readable

\- the operator is familiar with the Compose stack and restore procedure

\- no extra infrastructure rebuild is required



**### Assumptions and limitations**



\- the repo does not include a proven automated schedule

\- there is no replication or remote storage

\- the restore path depends on the local \`goinfre\` directory still existing

\- the current strategy is backup and restore, not continuous protection

\- actual RPO and RTO should be measured through documented recovery exercises, not assumed from the current design



**---**



**## 6. Security and reliability recommendations**



**### 1. Backups should be stored separately from the primary database**



A database backup stored on the same disk or same host as the primary data is not a true disaster recovery strategy. If the host disk fails or the directory is wiped, the primary database and the backup may disappear together.



**### 2. Goinfre should not be the only backup location**



\`$HOME/goinfre\` is a local working area and is not suitable as the only recovery target. To improve reliability, keep a copy on a separate disk, external storage, or another machine, and retain a secure copy outside the project host.



**### 3. Environment files and credentials must not be included in Git**



The project intentionally ignores the \`.env\` file, which is correct. Secrets such as database passwords, JWT keys, email credentials, OAuth tokens, and application secrets must remain outside source control.



**### 4. Backup restoration should be tested periodically**



The most common DR failure is not a backup creation issue but a restoration issue. A backup is not trustworthy until it is restored successfully in a test database. The project should perform a periodic restore validation on a non-production database.



**### 5. Protect backup files**



Recommended protections:



\- restrict access to the backup directory with the least-privilege permissions

\- limit who can read or delete backups

\- store a copy outside the project environment

\- verify file integrity before relying on a backup

\- rotate and archive backup files to a secure location

\- never log or print credentials in the same command output as a backup or restore operation



Examples:



\`\`\`bash

chmod 700 "$HOME/goinfre/postgres-backups"

chmod 600 "$HOME/goinfre/postgres-backups"/backup\_\*.sql

\`\`\`



This keeps the backup directory private to the owning account and prevents ordinary users from reading the SQL dumps. These are filesystem-level protections, not a substitute for off-host backup storage.



**---**



**## 7. Practical operational checklist**



**### Before a disaster**



1\. Ensure the \`.env\` file exists and contains the required PostgreSQL variables.

2\. Confirm the \`pg\` container can run and is healthy.

3\. Ensure the database backup directory exists.

4\. Run the backup script manually and verify the output file.

5\. Keep at least one backup outside the local project directory.

6\. Document the exact restore commands and the database identifiers used in production.



**### During a recovery event**



1\. Confirm the failure mode.

2\. Check container health and logs.

3\. Decide whether the issue is a container problem, app problem, or data problem.

4\. Restore a backup to a test database if data integrity is in doubt.

5\. Only then restore production data if the backup and validation are acceptable.

6\. Verify the app health endpoint and key data after recovery.



**### After recovery**



1\. Capture logs and note the root cause.

2\. Create a fresh backup after the database is healthy again.

3\. Review whether the backup strategy failed and improve automation.

4\. Update the incident notes and operational runbook.



**---**



**## 8. Summary**



The current project has a functional but simple DR posture:



\- PostgreSQL uses a host-mounted data directory

\- backups are a plain SQL dump generated with \`pg_dump\`

\- backup files are stored under \`$HOME/goinfre/postgres-backups\`

\- retention keeps only the latest 7 files

\- there is no repository-backed cron schedule proving regular backups

\- there is no remote or immutable backup copy in the codebase



This setup can recover from many operational problems, but it is not sufficient as a full production-grade disaster recovery plan without stronger automation, external backup storage, and periodic restore testing.
