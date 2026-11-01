# ==============================================================================
# HealthNex Production Multi-Stage Container Build
# Node.js 20 Alpine Minimal Standalone Image
# Security: Non-Root execution, minimal attack surface, optimized caching layers
# ==============================================================================

# Stage 1: Dependency resolution with locked package manifests
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --prefer-offline --no-audit

# Stage 2: Application compilation & asset generation
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Set production environment flags for build optimization
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Generate Convex codegen & Next.js production build
RUN npm run build

# Stage 3: Minimal secure production runtime runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Create unprivileged system user & group (Least Privilege Principle)
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy static assets and compiled standalone bundles
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Switch to unprivileged runtime user
USER nextjs

EXPOSE 3000

# Automated container healthcheck
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
