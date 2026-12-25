# alterbyte-saas-kit

[![Vercel](https://img.shields.io/github/deployments/alterbytedev/alterbyte-saas-kit/Production?label=vercel)](https://github.com/alterbytedev/alterbyte-saas-kit/deployments)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
![Node 24](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Speed test passed](https://img.shields.io/badge/speed_test-passed-brightgreen)

A starting point for business web apps: sign-in, roles and permissions, tenants with an activity log,
and a dashboard with ready-made tables, charts and forms.

> ### ⚡ Passed its speed test: 140 of 140
>
> Every page and function, with **20,000 people, 200,000 log entries and 50,000 projects** in the
> database, on **one** processor core.
>
> | Measured | Result | Limit |
> | --- | --- | --- |
> | Slowest database question of a page | **13 ms** (overview of the whole platform: 43 ms) | 100 ms |
> | One page of a list with 50,000 rows | **8 ms** | 100 ms |
> | Search in all 20,000 people | **69 ms** | 100 ms |
> | Screen reacts to typing and clicking, on a 4× slower device | **88 to 176 ms** | 300 ms |
>
> Measured in December 2026. `npm run speed` does it again on your computer, and
> [Testing](./docs/guide/testing.md#speed) explains it.

## Contents

1. [Start on your computer](#start-on-your-computer): [with one script](#with-one-script), [step by step](#step-by-step), [in the background](#keep-it-running-in-the-background)
2. [Go online](#go-online): your own server, or Vercel
3. [Features](#features) and [security](#security)
4. [Working with AI](#working-with-ai)
5. [Tech stack](#tech-stack), [project structure](#project-structure) and [everyday commands](#everyday-commands)
6. [Tests](#tests): automatic, and on demand
7. [Documentation](#documentation), and [when something goes wrong](./docs/guide/getting-started.md#problems)

## Start on your computer

For a new **Ubuntu** or **Debian**, also on a server or in WSL on Windows.

### With one script

```bash
sudo apt-get update && sudo apt-get install -y git
git clone https://github.com/alterbytedev/alterbyte-saas-kit.git
cd alterbyte-saas-kit
./scripts/install-dev.sh
```

It installs what is missing (Node.js 24, Docker with PostgreSQL, screen), makes your `.env`, fills the
database and starts the app in the background. That takes a few minutes.

**Ready:** open http://localhost:3000 and sign in with `admin@admin.com` / `admin123`.
This account is for your computer only.

### Step by step

The same by hand. On a Mac, install [Node.js 24](https://nodejs.org) and
[Docker Desktop](https://www.docker.com/products/docker-desktop/), and begin at step 2.

**1. Install Git, Node.js 24, Docker and screen**

```bash
sudo apt-get update
sudo apt-get install -y git curl openssl screen build-essential
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash -
sudo apt-get install -y nodejs
curl -fsSL https://get.docker.com | sudo sh
```

**2. Get the code**

```bash
git clone https://github.com/alterbytedev/alterbyte-saas-kit.git
cd alterbyte-saas-kit
```

**3. Start PostgreSQL**

```bash
sudo docker compose up -d --wait db
```

**4. Make your settings.** Copy the example, and put a secret of your own in it:

```bash
cp .env.example .env
sed -i.bak "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=\"$(openssl rand -base64 32)\"|" .env && rm .env.bak
```

These three are enough to start. The first and the last are right already:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nextjs_saas"
BETTER_AUTH_SECRET="k3J9...a secret of your own...x8Q="
APP_URL="http://localhost:3000"
```

**5. Install the packages, make the tables and start**

```bash
npm install
npm run db:setup
npm run dev -- --hostname 127.0.0.1
```

Open http://localhost:3000 and sign in with `admin@admin.com` / `admin123`. The address `127.0.0.1` keeps
others out, because everyone can read that password here.

**Emails** need no settings here: a link to verify an address or reset a password is printed in the
terminal of `npm run dev`. All settings: [Getting started](./docs/guide/getting-started.md#settings).

### Keep it running in the background

With `screen` the app goes on after you close the terminal. The script does this for you.

```bash
screen -dmS alterbyte npm run dev -- --hostname 127.0.0.1   # start
screen -r alterbyte                                         # look at it, leave with Ctrl+A, then D
screen -S alterbyte -X quit                                 # stop
```

The app runs on a server? Run this on your own computer, then open http://localhost:3000 there:

```bash
ssh -L 3000:localhost:3000 user@your-server
```

## Go online

| | Your own server (Ubuntu, Debian) | Vercel |
| --- | --- | --- |
| **How** | One script asks a few questions and does the rest: PostgreSQL, Nginx, https, a backup every night | Import the repository, paste one block of settings |
| **You need** | A server with 2 GB of memory, a domain | An account, a PostgreSQL database |
| **New version** | `git pull` and the same script | `git push` |
| **Steps** | **[On your own server](./docs/guide/deployment.md#on-your-own-server)** | **[On Vercel](./docs/guide/deployment.md#on-vercel)** |

On a server it is this, and the script tells you what is left to do:

```bash
sudo ./scripts/install-production.sh
```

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
[AGENTS.md](./AGENTS.md). Five **skills** take them through the work, from the first question to the
last test. Say what you want in your own words, and the agent picks the skill:

| You want | Skill | Say, for example |
| --- | --- | --- |
| A new feature, or a change | `build-feature` | "Operators need a page to keep track of invoices: number, customer, amount, due date. Viewers can only look." |
| The next piece of a large feature | `next-task` | "Next task of invoices." |
| To connect Python or another tool | `connect-system` | "When an invoice is overdue, let our Python script make a letter. That takes ten minutes." |
| Something repaired | `fix-bug` | "Saving an invoice shows Server error, only for operators. Here is the error context: ..." |
| A second look before you push | `review-change` | "Review this branch." |

To choose one yourself, start with `/build-feature` in Claude Code and Cursor, or `$build-feature` in Codex.

**For the best result**

1. **One feature at a time.** Three small requests go better than one large one.
2. **Say who uses it and what for**, not how to build it. The rules know how.
3. **Read the spec before you say yes.** The agent stops there. It is the cheapest moment to change your mind.
4. **Look at the screen yourself**, also on your phone.
5. **Ask for the report** when it is missing: what was tested, what was not, and which documents changed.

**To save tokens**, let a strong model think and a cheaper one build. Each row is a new session, so the
agent has little to read:

| Step | Model | You say |
| --- | --- | --- |
| 1. Write the spec and split it into small tasks | Strong, such as Opus | "Operators need a page for invoices: ..." |
| 2. Build, one task per session | Cheaper, such as Sonnet | "Next task of invoices." |
| 3. Review | Cheaper. Strong when it touches sign-in, permissions, tenants or the database | "Review this branch." |

A list of records needs less still: `npm run generate:feature` writes the table, page, forms, access and
tests in a second, [without any AI](./docs/guide/developer-guide.md#add-a-list-people-can-edit).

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
scripts          Set up a computer or a server, build, checks
docs             Guides, AI rules and feature specs
.agents/skills   The steps AI agents follow. .claude/skills is a copy
```

## Everyday commands

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run check` | The automatic tests, in one and a half minutes. Run it before you push |
| `npm run generate:feature` | Writes a new list with its table, page, forms, access and tests |
| `npm run db:migrate` | Makes a migration after you change the database schema |

See [all commands](./docs/guide/getting-started.md#commands).

## Tests

Short tests run with every change. Long ones run **on demand**: only when you ask for them.

### Automatic

AI agents run these by themselves, and so do you before a push. Nothing runs on GitHub.

| When | Command | Checks | Takes about |
| --- | --- | --- | --- |
| Every change | `npm run check` | Signing in, who may see and do what, data of tenants that stays apart, forms, code style, types, tidy layout, rules for maintenance, documents, known security problems in packages | 1.5 minutes |
| A screen changed | `PAGES=/the/page npx playwright test pages` | Only that page: contrast, keyboard, size of buttons, nothing scrolls sideways. Makes pictures of it in `test-results/pages` | 40 seconds |
| Sign-in, access or tenants changed | `npx playwright test auth` | Signing up, in and out in a real browser, and pages that stay closed | 1 minute |

### On demand

An agent says in its report which of these suit the change, and runs them when you say so.

| Command | Checks | Ask for it | Takes about |
| --- | --- | --- | --- |
| `npm run check:full` | **Everything on this page**, and the production build | Before a new version for your customers | 11 minutes |
| `npm run speed` | Every page and function with 20,000 people in the database | After a new page, list, table or query | 2 minutes |
| `npx playwright test pages` | Every page, large and on a phone | After a change to a shared component, colours or the layout | 4.5 minutes |
| `npm run test:e2e` | All browser tests | After an update of Next.js or another large package | 8 minutes |
| `npx playwright test sso` | Single sign-on with another website | After a change to it | 35 seconds |
| `npx playwright test example` | The homepage opens | To see whether browser tests work on your computer | 15 seconds |
| `npm run test:coverage` | Which server code has no test | When you wonder what to test next | 1.5 minutes |
| `npx playwright test editor`, `npx playwright test tasks`, `npx playwright test systems` <!-- samples:start --> | The samples for writing, background tasks and the Python service | After a change to one of these | 30 seconds, 2 minutes, 50 seconds <!-- samples:end --> |

Times are from a small server with one processor core. Browser tests and speed need PostgreSQL on this
computer. How to set them up, and what each test covers: [Testing](./docs/guide/testing.md).

<!-- samples:start -->
## Samples

After signing in you see a finished sample dashboard. Open **All samples** in the menu for every component and
finished example pages. When your product is ready, remove them all with
`npm run samples:remove`. [More about samples](./docs/guide/samples.md)
<!-- samples:end -->

## Documentation

| For | Start at |
| --- | --- |
| People | [docs/README.md](./docs/README.md) |
| Going online | [docs/guide/deployment.md](./docs/guide/deployment.md) |
| AI agents | [AGENTS.md](./AGENTS.md) |
| Contributors | [CONTRIBUTING.md](./CONTRIBUTING.md) |

## License

[MIT](./LICENSE)
