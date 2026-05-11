# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY tsconfig*.json ./
COPY nest-cli.json ./
COPY prisma ./prisma/
COPY libs ./libs/
COPY apps/api-gateway ./apps/api-gateway/

RUN npm ci
RUN npx prisma generate
RUN npx nest build api-gateway

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist/apps/api-gateway ./dist/
COPY --from=builder /app/node_modules ./node_modules/
COPY --from=builder /app/prisma ./prisma/

EXPOSE 3000

CMD ["node", "dist/main.js"]
