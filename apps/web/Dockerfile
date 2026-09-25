# DigiTwin web — production image.
# Build from the repository root: docker build -f apps/web/Dockerfile .
FROM node:22-alpine AS deps
WORKDIR /srv
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/
COPY packages/tokens/package.json ./packages/tokens/
RUN npm ci --workspace=@digitwin/web --include-workspace-root=false

FROM node:22-alpine AS build
WORKDIR /srv
COPY --from=deps /srv/node_modules ./node_modules
COPY --from=deps /srv/apps/web/node_modules ./apps/web/node_modules
COPY package.json package-lock.json ./
COPY apps/web ./apps/web
COPY packages ./packages
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace=@digitwin/web

FROM node:22-alpine AS runner
WORKDIR /srv
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S digitwin && adduser -S digitwin -G digitwin
COPY --from=build --chown=digitwin:digitwin /srv/node_modules ./node_modules
COPY --from=build --chown=digitwin:digitwin /srv/apps/web/node_modules ./apps/web/node_modules
COPY --from=build --chown=digitwin:digitwin /srv/apps/web/.next ./apps/web/.next
COPY --from=build --chown=digitwin:digitwin /srv/apps/web/package.json ./apps/web/package.json
COPY --from=build --chown=digitwin:digitwin /srv/package.json ./package.json
USER digitwin
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD wget -qO- http://localhost:3000/ >/dev/null 2>&1 || exit 1
CMD ["npm", "start", "--workspace=@digitwin/web", "--", "-p", "3000"]
