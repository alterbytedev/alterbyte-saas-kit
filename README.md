# alterbyte-saas-kit

[![Vercel](https://img.shields.io/github/deployments/alterbytedev/alterbyte-saas-kit/Production?label=vercel)](https://github.com/alterbytedev/alterbyte-saas-kit/deployments)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
![Node 24](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)

A starting point for business web apps: sign-in, roles and permissions, company
workspaces with an activity log, and a dashboard with ready-made tables, charts
and forms.

**[Set up locally](#set-up-locally)** ·
**[Deploy to Vercel](#deploy-to-vercel)** ·
**[Features](#features)** ·
**[Security](#security)** ·
**[Documentation](#documentation)** ·
**[Troubleshooting](./docs/guide/getting-started.md#problems)**

## Set up locally

**You need** [Node.js](https://nodejs.org) 24, Git, and PostgreSQL (or Docker).

```bash
git clone https://github.com/alterbytedev/alterbyte-saas-kit.git
cd alterbyte-saas-kit
docker compose up -d db        # skip if you already have PostgreSQL
cp .env.example .env           # before npm install, which reads it
```

In `.env`, set two values:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | With the Docker database, keep the value from `.env.example` |
| `BETTER_AUTH_SECRET` | The output of `openssl rand -base64 32` (at least 32 characters) |

Then install, create the tables and start the app:

```bash
npm install
npm run db:setup
npm run dev
```

Open http://localhost:3000 and sign in with `admin@admin.com` / `admin123`.
This account is for your computer only.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Falterbytedev%2Falterbyte-saas-kit&env=DATABASE_URL,BETTER_AUTH_SECRET,APP_URL,ADMIN_EMAIL,ADMIN_PASSWORD)

1. **Create a PostgreSQL database**, for example at [Neon](https://neon.tech), and copy its connection string.
2. **Import the repository** with the button above (it makes your own copy), or at [vercel.com/new](https://vercel.com/new).
3. **Add the environment variables:**

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | `postgresql://user:pass@host/db?sslmode=require` |
   | `BETTER_AUTH_SECRET` | A new secret, not the one from your computer |
   | `APP_URL` | `https://your-project.vercel.app`, without a slash at the end |
   | `ADMIN_EMAIL` | The email of the first administrator |
   | `ADMIN_PASSWORD` | A strong, unique password, not `admin123` |

4. **Deploy.** The build applies database migrations and creates the administrator.
5. **Sign in** at `/login` with that email and password.

Before you invite real users:

- [ ] **Email:** set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM`, an address on a domain that your mail service has verified. Without them, new users cannot verify their email, and nobody can get a password reset link.
- [ ] **Preview database:** give Preview deployments their own `DATABASE_URL`, so a test branch never changes production data.
- [ ] **Region:** run the Vercel functions close to the database.
- [ ] **Domain:** after you add your own domain, update `APP_URL` and redeploy.

All settings, including file storage, are listed in
[Getting started](./docs/guide/getting-started.md#settings).

## Features

| Area | Included |
| --- | --- |
| **Accounts** | Sign-up, sign-in, email verification, password reset, account settings |
| **Access control** | Roles and permissions that administrators change in the app |
| **Workspaces** | A personal workspace for everyone, and company workspaces with email invitations and owner, admin and member roles |
| **Activity log** | Who did what in each company, kept for 90 days |
| **Administration** | User management, site settings, error log |
| **Error tracking** | An error ID for users, the failing line of code for administrators, and a report to paste into an AI |
| **Interface** | Tables, charts, forms, dialogs, step flows and more, for desktop and phone |
| **Integrations** | Optional email (SMTP) and file storage (Cloudflare R2) |

Not included: billing and single sign-on.

## Security

- Passwords are hashed with Argon2id.
- Every page, API route and server action checks access on the server.
- Sign-in, sign-up, password reset and the API are rate limited, with counts shared by all servers.
- Pages are sent with security headers, including a Content Security Policy.
- Input is validated with Zod on the server, and forms use the same rules in the browser.
- The error log removes passwords, tokens and email addresses written in common forms.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Data | PostgreSQL, Prisma |
| Authentication | Better Auth |
| Interface | Tailwind CSS, shadcn/ui |
| Testing | Vitest, Playwright |

## Project structure

```text
src/app          Pages and API routes
src/components   Shared UI and layout
src/lib/server   Server-only code: auth, services, actions
src/config       Settings, navigation and site details
prisma           Database schema, migrations and seed
tests            Unit and end-to-end tests
docs             Guides, AI rules and feature specs
```

## Everyday commands

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run check` | Lint, types, tests and production build. Run it before you push |
| `npm run test:e2e` | End-to-end tests in a browser |
| `npm run db:migrate` | Makes a migration after you change the database schema |

See [all commands](./docs/guide/getting-started.md#commands).

<!-- samples:start -->
## Samples

After signing in, open **All samples** in the menu for every component and
finished example pages. When your product is ready, remove them all with
`npm run samples:remove`. [More about samples](./docs/guide/samples.md)
<!-- samples:end -->

## Documentation

| For | Start at |
| --- | --- |
| People | [docs/README.md](./docs/README.md) |
| AI agents | [AGENTS.md](./AGENTS.md) |
| Contributors | [CONTRIBUTING.md](./CONTRIBUTING.md) |

## License

[MIT](./LICENSE)
