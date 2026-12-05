FROM node:26

WORKDIR /app

COPY backend/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

COPY backend ./

EXPOSE 8081

ENTRYPOINT ["npm", "run", "dev"]
