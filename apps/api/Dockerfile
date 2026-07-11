# ---------- base ----------
FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
# graphicsmagick + ghostscript are required by pdf2pic (used by ai file extractor for scanned pdfs)
RUN apk add --no-cache graphicsmagick ghostscript
WORKDIR /app

# ---------- deps ----------
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile

# ---------- build ----------
FROM deps AS build
COPY packages/shared packages/shared
COPY apps/api apps/api
COPY tsconfig.base.json ./
RUN cd apps/api && pnpm exec prisma generate --config prisma/prisma.config.ts && cd ../..
RUN pnpm --filter @civicozero/shared build && \
    pnpm --filter @civicozero/api build
RUN pnpm --filter @civicozero/api deploy --prod /app/deployed
# copy generated prisma client into deployed node_modules
RUN cp -r node_modules/.pnpm/@prisma+client*/node_modules/.prisma /app/deployed/node_modules/.prisma

# ---------- runner ----------
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# graphicsmagick + ghostscript needed at runtime by pdf2pic for ai pdf extraction
RUN apk add --no-cache graphicsmagick ghostscript
RUN addgroup -S app && adduser -S app -G app

COPY --from=build /app/deployed/node_modules node_modules
COPY --from=build /app/deployed/package.json package.json
COPY --from=build /app/apps/api/dist dist
COPY --from=build /app/apps/api/prisma prisma

USER app
EXPOSE 3000
CMD ["node", "dist/apps/api/src/main"]
