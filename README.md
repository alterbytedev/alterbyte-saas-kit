# alterbyte-saas-kit

[![Vercel](https://img.shields.io/github/deployments/alterbytedev/alterbyte-saas-kit/Production?label=vercel)](https://github.com/alterbytedev/alterbyte-saas-kit/deployments)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
![Node 24](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)

A starting point for business web apps: sign-in, roles and permissions, tenants
with an activity log, and a dashboard with ready-made tables, charts
and forms.

**[Set up locally](#set-up-locally)** ·
**[Deploy to Vercel](#deploy-to-vercel)** ·
**[Features](#features)** ·
**[Security](#security)** ·
**[Working with AI](#working-with-ai)** ·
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

**Emails while developing:** leave `SMTP_*` empty and every email, such as a
verification or password reset link, is printed in the terminal that runs
`npm run dev`. Open the link from there.

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Falterbytedev%2Falterbyte-saas-kit&env=DATABASE_URL,BETTER_AUTH_SECRET,APP_URL,ADMIN_EMAIL,ADMIN_PASSWORD,SMTP_HOST,SMTP_PORT,SMTP_USER,SMTP_PASS,SMTP_FROM)

1. **Create a PostgreSQL database**, for example at [Neon](https://neon.tech), and copy its connection string.
2. **Import the repository** with the button above (it makes your own copy), or at [vercel.com/new](https://vercel.com/new).
3. **Add the [environment variables](#environment-variables)** below.
4. **Deploy.** The build applies database migrations and creates the first super admin.
5. **Sign in** at `/login` with that email and password.

### Environment variables

In Vercel: **Settings > Environment Variables**. Redeploy after every change,
because a running site keeps the old values.

| Name | | Vercel environment | Value |
| --- | --- | --- | --- |
| `DATABASE_URL` | **Required** | Production, and another database for Preview | `postgresql://user:pass@host/db?sslmode=require` |
| `BETTER_AUTH_SECRET` | **Required** | Production, and another one for Preview | Output of `openssl rand -base64 32` |
| `APP_URL` | **Required** | Production only | `https://app.yourdomain.com`, without a slash at the end. Links in emails start with it |
| `ADMIN_EMAIL` | **Required** | Production and Preview | Email of the first super admin, who runs the platform |
| `ADMIN_PASSWORD` | **Required** | Production and Preview | Strong and unique. Only used to create the account |
| `SMTP_HOST` | **Required** | Production and Preview | `smtp.resend.com` |
| `SMTP_USER` | **Required** | Production and Preview | `resend` |
| `SMTP_PASS` | **Required** | Production and Preview | Your Resend API key |
| `SMTP_FROM` | **Required** | Production and Preview | `noreply@yourdomain.com`, on a domain that is verified at Resend |
| `SMTP_PORT` | Optional | Production and Preview | `587` when left out. `465` also works |
| `BETTER_AUTH_URL` | Optional | Leave it out | Only if sign-in runs on another address than `APP_URL` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | Optional | Production and Preview | File storage with Cloudflare R2 |
| `SSO_NAME` with `SSO_ISSUER`, `SSO_CLIENT_ID`, `SSO_CLIENT_SECRET`, or with `SSO_LOGIN_URL`, `SSO_PUBLIC_KEY` (or `SSO_JWKS_URL`) | Optional | Production | People of another website of yours come in without signing in again, see [Single sign-on](./docs/guide/single-sign-on.md) |
| `AUTOMATION_URL`, `AUTOMATION_SECRET` | Optional | Production, and another service for Preview | Your own Python service, see [Other systems](./docs/guide/other-systems.md) |

The SMTP values are for [Resend](https://resend.com); any SMTP service works.
Without email the site runs, but new users cannot verify their address and
nobody can get a password reset link.

Before you invite real users:

- [ ] Sign up with another address and open the link in the email. If nothing arrives, the reason is under **Errors** in the dashboard.
- [ ] Check that Preview has its own `DATABASE_URL`. With a shared one, every test branch changes production data.
- [ ] Run the Vercel functions close to the database (**Settings > Functions**).
- [ ] After you add your own domain, update `APP_URL` and redeploy.

More about each setting is in
[Getting started](./docs/guide/getting-started.md#settings).

## Features

| Area | Included |
| --- | --- |
| **Accounts** | Sign-up by invitation or open to everyone, sign-in, email verification, password reset, account settings |
| **Single sign-on** | People who are signed in on another website of yours come in with one click, and are signed out with it. With OpenID Connect (Keycloak, Auth0, Entra) or a small page in Laravel, WordPress, Next.js or Firebase |
| **Access control** | Tenant admin, Operator and Viewer, and a page to change what each one can do |
| **Tenants** | Multi-tenant or single tenant, with one switch in the app. Every customer has their own people and data, with email invitations |
| **Background tasks** | Work of many minutes that goes on when people leave the page, with progress, pause, try again and news in the bell. Also for work of another system |
| **Activity log** | Who did what in each tenant, kept for 90 days |
| **Notifications** | A bell for invitations, changed roles and a changed password |
| **Platform pages** | For super admins: tenants, users, site settings, error log |
| **Error tracking** | An error ID for users, the failing line of code for super admins, and a report to paste into an AI |
| **Interface** | Tables, charts, forms, dialogs, step flows, calendars, boards to drag cards on, file upload with a PDF viewer, CSV import, signatures and more, for desktop and phone |
| **Writing** | A field with light formatting, and a page to write articles on that saves by itself. Paste text with its pictures from a website, Google Docs or Notepad |
| **Other systems** | One safe way to call other systems and to receive their messages, and a Python service to start your automation from |
| **Integrations** | Optional email (SMTP) and file storage (Cloudflare R2) |

Not included: billing, SAML, and more than one other website for single sign-on.

## Security

- Passwords are hashed with Argon2id.
- Every page, API route and server action checks access on the server. Open are only `/api/health`, the error reports of browsers, news about a background task, which needs the token of that one task, and messages of other systems, which need a signature.
- Sign-in, sign-up, password reset and the API are rate limited, with counts shared by all servers.
- Pages are sent with security headers, including a Content Security Policy.
- Input is validated with Zod on the server, and forms use the same rules in the browser.
- The error log removes passwords, tokens and email addresses written in common forms.

## Working with AI

Codex, Cursor and Claude Code read the rules of this project by themselves, in
[AGENTS.md](./AGENTS.md). Three **skills** take them through the work, from the first question to the
last test. Say what you want in your own words, and the agent picks the skill:

| You want | Skill | Say, for example |
| --- | --- | --- |
| A new feature, or a change | `build-feature` | "Operators need a page to keep track of invoices: number, customer, amount, due date. Viewers can only look." |
| To connect Python or another tool | `connect-system` | "When an invoice is overdue, let our Python script make a letter. That takes ten minutes." |
| Something repaired | `fix-bug` | "Saving an invoice shows Server error, only for operators. Here is the error context: ..." |

To choose one yourself, start with `/build-feature` in Claude Code and Cursor, or `$build-feature` in Codex.

**For the best result**

1. **One feature at a time.** Three small requests go better than one large one.
2. **Say who uses it and what for**, not how to build it. The rules know how.
3. **Read the spec before you say yes.** The agent stops there. It is the cheapest moment to change your mind.
4. **Look at the screen yourself**, also on your phone.
5. **Ask for the report** when it is missing: what was tested, what was not, and which documents changed.

More examples, and how to change a skill or a rule: [Working with AI agents](./docs/guide/ai-agents.md).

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
services         Your Python service, a program of its own
tests            Unit and end-to-end tests
docs             Guides, AI rules and feature specs
.agents/skills   The steps AI agents follow. .claude/skills is a copy
```

## Everyday commands

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run check` | Lint, types, tests, production build and speed. Run it before you push |
| `npm run test:e2e` | End-to-end tests in a browser |
| `npm run speed` | Measures every page and function with thousands of rows. Part of the check |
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
