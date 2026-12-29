FROM node:22-bookworm-slim
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
COPY metadata/ /app/metadata/
EXPOSE 3000
USER node
CMD ["node", "index.js"]