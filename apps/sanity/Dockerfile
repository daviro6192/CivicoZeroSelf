# ---------- base ----------
FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

# ---------- deps ----------
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/sanity/package.json apps/sanity/package.json
RUN pnpm install --frozen-lockfile

# ---------- build ----------
FROM deps AS build
COPY apps/sanity apps/sanity
COPY tsconfig.base.json ./
RUN pnpm --filter @civicozero/sanity build

# ---------- runner ----------
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app

COPY --from=build /app/apps/sanity/dist dist
COPY --from=deps /app/node_modules node_modules
COPY --from=build /app/apps/sanity/package.json package.json

USER app
EXPOSE 3333
CMD ["npx", "sanity", "start", "--port", "3333", "--host", "0.0.0.0"]
