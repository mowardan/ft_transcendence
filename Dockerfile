FROM node:latest

RUN apt-get update && apt install -y npm \
	iproute2 && \
	rm -rf /var/lib/apt/lists/*

COPY . /frontend

WORKDIR /frontend

RUN npm update && npm install

EXPOSE 5173

ENTRYPOINT ["npm", "run", "dev"]
