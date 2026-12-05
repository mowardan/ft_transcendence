# Docker Commands

## Project Requirements

Run the commands from the project root:

```bash
cd /home/zael-mou/ft_transcendence
```

The Docker Compose configuration requires:

- `.env` in the project root
- TLS certificates inside `./certs/`
- Vault runtime secrets inside `./runtime-secrets/`
- Docker and Docker Compose installed

The project Compose file contains these services:

- `nginx`
- `status`
- `pg`
- `backend`
- `vault`
- `frontend`
- `cadvisor`
- `prometheus`
- `node-exporter`
- `grafana`

## Environment Variables

Docker Compose automatically reads variables from `.env` in the project root.

Grafana SMTP is configured with:

```bash
GRAFANA_SMTP_PASSWORD=your_gmail_app_password
```

Do not commit real passwords or secret values to Git.

Verify the resolved Compose configuration:

```bash
docker compose config
```

## Start the Project

Build images and start all services:

```bash
docker compose up --build -d
```

Start all services without rebuilding:

```bash
docker compose up -d
```

Start with a specific Compose file:

```bash
docker compose -f docker-compose.yml up -d --build
```

The Makefile provides the same normal startup command:

```bash
make up
```

## Start Individual Services

Start PostgreSQL only:

```bash
docker compose up -d pg
```

Start the backend only:

```bash
docker compose up -d backend
```

Start the complete application services:

```bash
docker compose up -d nginx status pg backend vault frontend
```

Start the monitoring stack:

```bash
docker compose up -d prometheus node-exporter cadvisor grafana
```

Start one monitoring service:

```bash
docker compose up -d node-exporter
```

## Container Status

List running project containers:

```bash
docker compose ps
```

List containers, including stopped containers:

```bash
docker compose ps -a
```

Use the Makefile shortcut:

```bash
make ps
```

## Logs

Follow logs from all services:

```bash
docker compose logs -f
```

View logs for the backend:

```bash
docker compose logs -f backend
```

View logs for PostgreSQL:

```bash
docker compose logs -f pg
```

View logs for Grafana:

```bash
docker compose logs -f grafana
```

View logs for Vault:

```bash
docker compose logs -f vault
```

View recent logs without following:

```bash
docker compose logs --tail=100 backend
```

The Makefile follows all logs:

```bash
make logs
```

## Stop Services

Stop all running services without removing containers:

```bash
docker compose stop
```

Stop one service:

```bash
docker compose stop node-exporter
```

Stop the monitoring stack:

```bash
docker compose stop prometheus node-exporter cadvisor grafana
```

Use the Makefile shortcut:

```bash
make stop
```

## Start Stopped Services

Start all stopped project containers:

```bash
docker compose start
```

Start Node Exporter again:

```bash
docker compose start node-exporter
```

Use the Makefile shortcut:

```bash
make start
```

## Restart Services

Restart all services:

```bash
docker compose restart
```

Restart the backend:

```bash
docker compose restart backend
```

Restart Vault:

```bash
docker compose restart vault
```

Use the Makefile shortcut:

```bash
make restart
```

## Rebuild Services

Rebuild all images:

```bash
docker compose build
```

Rebuild only the backend:

```bash
docker compose build backend
```

Rebuild and recreate all services:

```bash
docker compose up -d --build --force-recreate
```

Rebuild and recreate the backend:

```bash
docker compose up -d --build --force-recreate backend
```

## Remove Services

Stop containers and remove containers and networks:

```bash
docker compose down
```

Use the Makefile shortcut:

```bash
make down
```

Stop containers, remove containers and networks, and remove named volumes:

```bash
docker compose down -v
```

## Container Inspection

Open a shell inside the backend:

```bash
docker compose exec backend sh
```

Open a PostgreSQL shell:

```bash
docker compose exec pg psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
```

Open a shell inside Vault:

```bash
docker compose exec vault sh
```

Inspect container resource usage:

```bash
docker stats
```

## Monitoring Tests

The monitoring stack is available at:

- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000`

To test the Grafana `ServiceDown` alert:

```bash
docker compose stop node-exporter
```

Wait at least two minutes, then verify that Prometheus reports the Node Exporter target as unavailable at:

```text
http://localhost:9090/targets
```

Start Node Exporter again:

```bash
docker compose start node-exporter
```

Grafana should send a Resolved notification after the target recovers.

## Cleanup

Remove unused containers, images, and networks:

```bash
docker system prune -f
```

Use the Makefile cleanup target:

```bash
make clean
```

Remove all unused images and volumes:

```bash
docker system prune -a --volumes -f
```

The Makefile fully cleans containers and volumes:

```bash
make fclean
```

Warning: `make fclean` deletes project data stored in Docker volumes. The PostgreSQL database and uploaded-file volume will be removed.

## Common Makefile Commands

| Command | Action |
|---|---|
| `make up` | Build and start the project |
| `make down` | Stop and remove containers and networks |
| `make stop` | Stop containers |
| `make start` | Start stopped containers |
| `make restart` | Restart containers |
| `make logs` | Follow all container logs |
| `make ps` | List project containers |
| `make clean` | Run Compose down and Docker system prune |
| `make fclean` | Run full cleanup, including Docker volumes |
| `make re` | Run full cleanup and restart the project |
