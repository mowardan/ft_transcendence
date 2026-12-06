NAME = transcendence

COMPOSE = docker compose
COMPOSE_FILE = docker-compose.yml

all: up

up: vault-init
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --build
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d --force-recreate backend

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
	@$(COMPOSE) -f $(COMPOSE_FILE) down --rmi local --volumes --remove-orphans

re: down up

.PHONY: all  up vault-init vault down stop start restart logs ps clean fclean re
