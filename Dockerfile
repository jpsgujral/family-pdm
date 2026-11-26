FROM node:24-slim

WORKDIR /app

# Build client
COPY client/package*.json ./client/
RUN npm ci --prefix client
COPY client/ ./client/
RUN npm run build --prefix client

# Build server
COPY server/package*.json ./server/
RUN npm ci --prefix server
COPY server/ ./server/
RUN npm run build --prefix server

WORKDIR /app/server
ENV NODE_ENV=production
EXPOSE 4000

CMD ["node", "dist/index.js"]
