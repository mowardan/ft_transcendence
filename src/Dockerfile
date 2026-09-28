FROM node:latest

RUN apt-get update && \
	apt install -y \
	iputils-ping \
	iproute2 \
	npm && \
	rm -rf /var/lib/apt/lists/*

COPY ./backend /app

WORKDIR /app/authentication/init

RUN npm install

EXPOSE 8081

ENTRYPOINT ["npm", "run", "dev"]
