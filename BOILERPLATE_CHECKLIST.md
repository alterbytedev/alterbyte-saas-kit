# Boilerplate checklist

Use this after cloning to go from zero to a running app and your first custom feature.

1. **Install** — `npm install` (generates the Prisma client via `postinstall`).
2. **Environment** — `cp .env.example .env`, then set:
   - `DATABASE_URL` (local Postgres or Neon; see [README.md](README.md) Docker snippet)
   - `BETTER_AUTH_SECRET` — run `npx @better-auth/cli secret` and paste the value
   - `APP_URL` — optional locally (defaults to `http://localhost:3000`); required in production
3. **Database** — `npm run db:setup` (schema push + seed in development).
4. **Run** — `npm run dev` → open [http://localhost:3000](http://localhost:3000).
5. **Sign in** — Use the dev admin from the seed (see [README.md](README.md)) or `/signup` if sign-up is enabled.
6. **Remove demos (when ready)** — `npm run remove:examples` drops the example CRUD, upload, and external-data bundle.
7. **First CRUD** — `npm run generate:resource your-resource` then `npx prisma migrate dev` or `db:push` as you prefer. Details: [docs/ADDING_FEATURES.md](docs/ADDING_FEATURES.md) or [USER_GUIDE.md §14](USER_GUIDE.md#14-consolidated-guide-adding-features).
8. **Before push** — `npm run ci:check` (lint, types, tests, Prisma, production build with CI-style env defaults).

Further reading: [USER_GUIDE.md](USER_GUIDE.md), [AGENTS.md](AGENTS.md).
