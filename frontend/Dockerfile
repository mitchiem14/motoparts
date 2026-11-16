# ---- Stage 1: Dependencies ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm install

# ---- Stage 2: Build ----
# Cần NEXT_PUBLIC_API_URL lúc BUILD (không phải chỉ lúc runtime) vì Next.js nhúng
# biến NEXT_PUBLIC_* trực tiếp vào bundle JavaScript phía client.
FROM node:20-alpine AS builder
WORKDIR /app
ARG NEXT_PUBLIC_API_URL=http://localhost:5000/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build
# next.config.js có output: "standalone" -> kết quả nằm ở .next/standalone

# ---- Stage 3: Production ----
# Chỉ copy đúng những gì cần chạy - image cuối cùng rất nhẹ, không có node_modules đầy đủ
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
