# ---- Stage 1: Build ----
# Cài đầy đủ dependencies (kể cả devDependencies) để chạy được TypeScript compiler
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src
RUN npm run build
# Kết quả: /app/dist chứa JavaScript đã biên dịch

# ---- Stage 2: Production ----
# Chỉ cài dependencies thực sự cần lúc chạy (không có TypeScript, ts-node...) -> image nhẹ hơn nhiều
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --omit=dev

COPY --from=builder /app/dist ./dist

EXPOSE 5000
CMD ["node", "dist/server.js"]
