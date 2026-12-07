NAME = transcendence

COMPOSE = docker compose
COMPOSE_FILE = docker-compose.yml

all: up

up: vault-init
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --build
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --force-recreate backend
	@$(MAKE) health-summary

vault:
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --build vault

vault-init: vault
	@bash ./scripts/init-vault.sh

down:
	@$(COMPOSE) -f $(COMPOSE_FILE) down

stop:
	@$(COMPOSE) -f $(COMPOSE_FILE) stop

start:
	@$(COMPOSE) -f $(COMPOSE_FILE) start

restart:
	@$(COMPOSE) -f $(COMPOSE_FILE) restart

logs:
	@$(COMPOSE) -f $(COMPOSE_FILE) logs -f

ps:
	@$(COMPOSE) -f $(COMPOSE_FILE) ps

clean: down

fclean:
	@echo "Removing this Compose project's containers, images, networks, and volumes; Vault data will be erased."
	@rm -f ./runtime-secrets/vault-init.json
	@$(COMPOSE) -f $(COMPOSE_FILE) down --rmi local --volumes --remove-orphans

re: down up

health-summary:
	@printf '%s\n' \
	' ┌───────────────┬─────────────────────────────────────┬─────────────────────────────────────────────┐' \
	' │ Container     │ Healthcheck                         │ Status                                      │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ nginx         │ https://127.0.0.1:8443/health/live  │ ✅ Added                                    │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ status        │ http://127.0.0.1:3000/health        │ ✅ Already existed                          │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ pg            │ pg_isready                          │ ✅ Already existed                          │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ backend       │ https://127.0.0.1:8081/health/ready │ ✅ Already existed                          │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ vault         │ vault status                        │ ✅ Already existed                          │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ frontend      │ http://127.0.0.1:5173/              │ ✅ Added                                    │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ cAdvisor      │ —                                   │ ❌ Removed (distroless image, no wget/curl) │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ prometheus    │ http://127.0.0.1:9090/-/healthy     │ ✅ Added                                    │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ node-exporter │ http://127.0.0.1:9100/metrics       │ ✅ Added                                    │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ grafana       │ http://127.0.0.1:3000/api/health    │ ✅ Added                                    │' \
	' └───────────────┴─────────────────────────────────────┴─────────────────────────────────────────────┘'

.PHONY: all up vault-init vault down stop start restart logs ps clean fclean re health-summary
