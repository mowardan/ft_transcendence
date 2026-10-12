NAME = transcendence

COMPOSE = docker compose
COMPOSE_FILE = docker-compose.yml

all: build up

build:
	$(COMPOSE) -f $(COMPOSE_FILE) build

up:
	$(COMPOSE) -f $(COMPOSE_FILE) up -d

down:
	$(COMPOSE) -f $(COMPOSE_FILE) down

stop:
	$(COMPOSE) -f $(COMPOSE_FILE) stop

start:
	$(COMPOSE) -f $(COMPOSE_FILE) start

restart:
	$(COMPOSE) -f $(COMPOSE_FILE) restart

logs:
	$(COMPOSE) -f $(COMPOSE_FILE) logs -f

ps:
	$(COMPOSE) -f $(COMPOSE_FILE) ps

clean: down
	docker system prune -f

fclean: down
	docker system prune -a --volumes -f

re: fclean all

.PHONY: all build up down stop start restart logs ps clean fclean re
