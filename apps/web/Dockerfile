# ---------- base ----------
FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

# ---------- deps ----------
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile

# ---------- build ----------
# ---------- build ----------
FROM deps AS build
COPY packages/shared packages/shared
COPY apps/web/src apps/web/src
COPY apps/web/public apps/web/public
COPY apps/web/next.config.ts apps/web/next.config.ts
COPY apps/web/postcss.config.js apps/web/postcss.config.js
COPY apps/web/tailwind.config.ts apps/web/tailwind.config.ts
COPY apps/web/tsconfig.json apps/web/tsconfig.json
COPY apps/web/components.json apps/web/components.json
COPY tsconfig.base.json ./
ENV NEXT_TELEMETRY_DISABLED=1
ARG API_URL=http://localhost:3000
ENV API_URL=${API_URL}
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ENV NEXT_PUBLIC_TURNSTILE_SITE_KEY=${NEXT_PUBLIC_TURNSTILE_SITE_KEY}
RUN pnpm --filter @civicozero/shared build && \
    pnpm --filter @civicozero/web build

# ---------- runner ----------
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app

COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
COPY --from=build /app/apps/web/public apps/web/public

USER app
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
