# Multi-stage Dockerfile for ReliefHub

# Stage 1: Build Frontend
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# Stage 2: Build Server & Production Image
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Install server dependencies
COPY server/package*.json ./server/
RUN cd server && npm install --omit=dev

# Copy server code and Prisma schema
COPY server/ ./server/
COPY --from=client-builder /app/client/dist ./client/dist

# Generate Prisma Client (supports SQLite or PostgreSQL via DATABASE_URL at runtime)
RUN cd server && npx prisma generate

EXPOSE 5000

CMD ["node", "server/src/server.js"]
