# Production image. Not tested in CI: build it once on your server with
#   docker build -t saas-kit .
# Then run it with the settings of .env (see docs/guide/deployment.md#with-docker).
FROM node:24-bookworm-slim AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# Prisma's postinstall reads DATABASE_URL, so a placeholder is set for the install only.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm ci

FROM deps AS build
COPY . .
# Settings for the build only; they are not kept in the image. The real ones come at run time.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    BETTER_AUTH_SECRET=build-only-secret-that-is-at-least-thirty-two-characters \
    APP_URL=http://localhost:3000 \
    npm run build:app

FROM node:24-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
COPY --from=build /app /app
EXPOSE 3000
# The database schema is brought up to date on every start, before the app answers.
CMD ["sh", "-c", "npx prisma migrate deploy && npx next start -H 0.0.0.0 -p ${PORT}"]
