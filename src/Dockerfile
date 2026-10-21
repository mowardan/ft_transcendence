FROM node:latest

COPY ./backend /app

WORKDIR /app/authentication/init

RUN npm install

EXPOSE 8081

ENTRYPOINT ["npm", "run", "dev"]
