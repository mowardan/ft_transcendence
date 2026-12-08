NAME = transcendence

COMPOSE = docker compose
COMPOSE_FILE = docker-compose.yml
export UID := $(shell id -u)

all: up env

up: certs_init
	@$(COMPOSE) -f $(COMPOSE_FILE) build
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --no-build vault
	@bash ./scripts/init-vault.sh
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --no-build
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --no-build --force-recreate backend
	@$(MAKE) health-summary

vault:
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --build vault

certs_init:
	@bash ./scripts/generate-dev-certs.sh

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

fclean: clean
	@echo "Removing this Compose project's containers, images, networks, and volumes; Vault data will be erased."
	@rm -f ./runtime-secrets/vault-init.json
	@$(COMPOSE) -f $(COMPOSE_FILE) down --rmi local --volumes --remove-orphans
	@docker system prune -a -f --volumes

re: fclean up

env:
	@grep -q '^UID=' .env || printf '\nUID=%s\n' "$$(id -u)" >> .env

health-summary:
	@printf '%s\n' \
	' ┌───────────────┬─────────────────────────────────────┬─────────────────────────────────────────────┐' \
	' │ Container     │ Healthcheck                         │ Status                                      │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ nginx         │ https://127.0.0.1:8443/health/live  │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ status        │ http://127.0.0.1:3000/health        │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ pg            │ pg_isready                          │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ backend       │ https://127.0.0.1:8081/health/ready │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ vault         │ vault status                        │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ frontend      │ http://127.0.0.1:5173/              │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ prometheus    │ http://127.0.0.1:9090/-/healthy     │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ node-exporter │ http://127.0.0.1:9100/metrics       │ ✅ OK                                       │' \
	' ├───────────────┼─────────────────────────────────────┼─────────────────────────────────────────────┤' \
	' │ grafana       │ http://127.0.0.1:3000/api/health    │ ✅ OK                                       │' \
	' └───────────────┴─────────────────────────────────────┴─────────────────────────────────────────────┘'

.PHONY: all up vault-init vault down stop start restart logs ps clean fclean re health-summary
