# syntax=docker/dockerfile:1
FROM node:latest

WORKDIR /app/authentication

COPY backend/authentication/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

COPY backend/authentication/ ./

EXPOSE 8081

ENTRYPOINT ["npm", "run", "dev"]
