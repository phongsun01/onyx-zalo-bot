# ─── Stage 1: Builder ────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /build

# Cài dependencies trước (tận dụng Docker layer cache)
COPY package*.json ./
RUN npm ci

# Copy source và build TypeScript
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# ─── Stage 2: Runtime ────────────────────────────────────────────────────────
FROM node:20-alpine AS runtime
WORKDIR /app

# Chỉ cài production dependencies
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy built JS từ stage builder
COPY --from=builder /build/dist ./dist

# Thư mục data được mount từ ngoài vào (credential, sessions, config)
# /app/data -> bind mount từ host hoặc Docker volume
VOLUME ["/app/data"]

# Biến môi trường mặc định (override bằng docker-compose hoặc -e)
ENV NODE_ENV=production \
    CONFIG_PATH=/app/data/config.json

LABEL org.opencontainers.image.title="onyx-zalo-bot" \
      org.opencontainers.image.description="Zalo bot integration for Onyx AI" \
      org.opencontainers.image.source="https://github.com/phongsun01/onyx-zalo-bot"

CMD ["node", "dist/index.js"]
