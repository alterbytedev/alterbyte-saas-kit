# alterbyte-saas-kit

[![Vercel](https://img.shields.io/github/deployments/alterbytedev/alterbyte-saas-kit/Production?label=vercel)](https://github.com/alterbytedev/alterbyte-saas-kit/deployments)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
![Node 24](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Speed test passed](https://img.shields.io/badge/speed_test-passed-brightgreen)

A starting point for business web apps: sign-in, roles and permissions, tenants with an activity log,
payments, work in the background, a link to your Python scripts, and a dashboard with ready-made tables,
charts and forms.

> **⚡ Fast, also when it is full.** With 20,000 people and 50,000 projects in the database, a page of a list
> takes 19 ms in the database and a search in all people 54 ms. All speed tests pass:
> [what was measured](./docs/guide/testing.md#speed).

## Contents

1. [Start on your computer](#start-on-your-computer)
2. [Settings](#settings-env): what every value in `.env` is for
3. [Connect your Python service](#connect-your-python-service-fastapi): one secret for both sides
4. [Working with AI](#working-with-ai): three prompts from idea to feature
5. [Go online](#go-online): your own server, Vercel or Docker
6. [Features](#features) and [security](#security)
7. [Tech stack](#tech-stack), [project structure](#project-structure) and [everyday commands](#everyday-commands)
8. [Tests](#tests)
9. [Documentation](#documentation), and [when something goes wrong](./docs/guide/getting-started.md#problems)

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

The same by hand, also for a Mac.

<details>
<summary><b>Show the five steps</b></summary>

On a Mac, install [Node.js 24](https://nodejs.org) and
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

</details>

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

## Settings (.env)

All settings are in one file, `.env`. Start with a copy of [.env.example](./.env.example). On your computer only the
first three are needed. Changed one? Start the app again.

| Setting | For | Get it | Example |
| --- | --- | --- | --- |
| `DATABASE_URL` | The database. **Required** | Docker gives the example; online: your host, such as Neon | `postgresql://postgres:postgres@localhost:5432/nextjs_saas` |
| `BETTER_AUTH_SECRET` | Signs sign-ins. **Required**. Changing it signs everyone out | `openssl rand -base64 32` | 44 random characters |
| `APP_URL` | Address of your site. **Required** online | Your domain, without a slash at the end | `https://app.example.com` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first super admin. Online | Choose them | `you@example.com` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Sending email. Without it, emails print in the terminal | A mail service, such as [Resend](https://resend.com) | `smtp.resend.com`, `587` |
| `AUTOMATION_URL`, `AUTOMATION_SECRET` | The [Python service](#connect-your-python-service-fastapi) | `echo "whsec_$(openssl rand -base64 32)"` | `http://localhost:8000` |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | [Payments](./docs/guide/payments.md) with Stripe | Stripe dashboard | `sk_test_...`, `whsec_...` |
| `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN` | Payments with Xendit | Xendit dashboard | `xnd_development_...` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | File uploads | Cloudflare R2. The public address is optional | `my-files` |
| `SSO_*` | [Single sign-on](./docs/guide/single-sign-on.md) from your other website | The guide says which ones | `https://id.company.com/realms/main` |
| `CRON_SECRET` | **Only on Vercel**: proves that Vercel starts your timed jobs | `openssl rand -hex 32` | 64 random characters |
| `CRON_ENABLED` | Timed jobs in this server. `false` on all but one server when several run | Leave it out | `true` |
| `DB_PORT` | Port 5432 is taken on your computer. Change `DATABASE_URL` too | | `5433` |
| `BETTER_AUTH_URL` | Only when sign-in runs on another address than the app | | |

**Where to put them online:** on Vercel under **Settings > Environment Variables**, then deploy again. On your own
server in `/opt/alterbyte/.env`, then `sudo systemctl restart alterbyte`.

## Connect your Python service (FastAPI)

The app (Next.js) and the Python service in `services/automation` (FastAPI) talk over HTTP. Both sign what they
send with **one secret**, so strangers are refused. You write no signing code: it is there on both sides.

```text
Dashboard button ─► server action ─► callSystem ── signed ──► FastAPI route (SignedId) ─► jobs.py
        bell, progress bar ◄──────── signed ───────────────── report() / send_event()
```

You need Python 3.11 or newer (on Ubuntu and Debian also `sudo apt-get install -y python3-venv`).

### 1. Make the secret, once

In the root of the project. This adds two lines to your `.env`:

```bash
echo 'AUTOMATION_URL="http://localhost:8000"' >> .env
echo "AUTOMATION_SECRET=\"whsec_$(openssl rand -base64 32)\"" >> .env
```

| Setting | Next.js reads it | FastAPI reads it |
| --- | --- | --- |
| `AUTOMATION_SECRET` | Yes, to sign and to check | Yes, **the same value** |
| `AUTOMATION_URL` | Yes: where Python is | No |
| `APP_URL` (there already) | Yes | Yes: where to send news back |

The secret stays on the server. Never put it in code, in git or in a name that starts with `NEXT_PUBLIC_`.

### 2. Start FastAPI, in a second terminal

```bash
cd services/automation
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# FastAPI does not read .env by itself. This takes only the two settings it needs.
set -a; eval "$(grep -E '^(APP_URL|AUTOMATION_SECRET)=' ../../.env)"; set +a
.venv/bin/uvicorn main:app --port 8000 --reload
```

Next time you only need the last two commands.

### 3. Start the app again, and try it

Stop `npm run dev` and start it again, so it reads the new settings. Running it with `screen`?
`screen -S alterbyte -X quit`, then start it as above.

```bash
curl http://localhost:8000/health      # {"status":"ok"}
```
<!-- samples:start -->
Then sign in, open **Other systems** in the menu and press **Calculate**, or start the short, medium or long job.
<!-- samples:end -->

### 4. Add your own

Python, at the end of `services/automation/main.py`:

```python
class Order(BaseModel):
    kilos: float = Field(gt=0)


@app.post("/shipping-price")
def shipping_price(_: SignedId, order: Order) -> dict[str, float]:
    return {"price": round(5 + order.kilos * 1.2, 2)}
```

TypeScript, in an `actions.ts` next to your page:

```ts
"use server";

import { z } from "zod";
import { automation } from "@/config/systems";
import type { ActionResult } from "@/lib/forms";
import { showRules, withActionPermission } from "@/lib/server/action-helpers";
import { callSystem } from "@/lib/server/call-system";

export async function getShippingPrice(kilos: number): Promise<ActionResult<{ price: number }>> {
  // Use the permission of your own page here.
  return withActionPermission(["app:dashboard"], async () => {
    if (!automation) return { error: "The Python service is not set up." };
    const system = automation;
    const ask = async () => ({
      data: await callSystem(system, "/shipping-price", {
        answer: z.object({ price: z.number() }),
        body: { kilos: z.number().positive().parse(kilos) },
      }),
    });
    return (await showRules(ask)) as ActionResult<{ price: number }>;
  });
}
```

`SignedId` in Python and `callSystem` in TypeScript do the signing. A route without `SignedId` is open to everyone.

### Online

Set the same `AUTOMATION_SECRET` on both hosts, another one than on your computer.

| Where | Settings |
| --- | --- |
| The app (Vercel, or `/opt/alterbyte/.env` on your server) | `AUTOMATION_URL` (https) and `AUTOMATION_SECRET` |
| The Python host | `AUTOMATION_SECRET` and `APP_URL` |

### When it does not work

| You see | Do |
| --- | --- |
| "The Python service is not set up" | The two lines are not in `.env`, or the app was not started again |
| "Automation does not answer now" | Is FastAPI running? `curl` the health address |
| `KeyError: 'AUTOMATION_SECRET'` when Python starts | Run the `set -a` line in the same terminal |
| Python answers 401 | The secret differs, or a clock is more than five minutes wrong. Start both again |

Long work, news from Python and going online step by step: [Other systems](./docs/guide/other-systems.md).

## Working with AI

Build a feature with three prompts. They work in Claude Code, Cursor and Codex. This example makes a page for
invoices; change the words to yours. No Opus or Sonnet? Take a strong model where it says Opus, and a cheaper one
for Sonnet.

### 1. Make the spec

**Opus, medium effort**

```text
Make a spec for invoices.

Input: number, customer, amount, due date.
Output: a list with search. A button marks an invoice as paid.
Who: viewers look, operators add and change, admins delete.
```

The AI runs `npm run generate:spec`, fills in the spec, asks at most three questions, and waits. Read it and change what you want. Then, in the
same session:

```text
OK
```

It splits the work into tasks.

### 2. Build it

**Sonnet, medium effort, in a new session**

```text
Next task of invoices.
```

It builds one task, tests it and stops. Look at the result, then send the same prompt in a **new session** until
all tasks are done. A new session has less to read, so it costs less.

A task marked "strong model"? Use Opus for that one.

### 3. Review it

**Sonnet, in a new session.** Opus when it is about sign-in, permissions, data of customers or the database.

```text
Review this branch.
```

You get a list of mistakes. Then say which to repair:

```text
Fix 1 and 2.
```

All good? `Commit and push it.`

### Other work

Each needs one prompt:

| You want | Model | Prompt |
| --- | --- | --- |
| A small change | Sonnet | `On the invoices page, show the due date in red when it is late.` |
| A bug fixed | Sonnet | `Saving an invoice shows "Server error", only for operators. Error: <paste it>` |
| Python or another tool | Opus | `When an invoice is late, our Python script makes a letter. That takes ten minutes.` |
| Only a simple list | None | `npm run generate:feature invoice number:text amount:money`, in the terminal. [All options](./docs/guide/developer-guide.md#add-a-list-people-can-edit) |

Stuck after two tries? Start a new session with Opus.

You do not run any script yourself: the AI does. `npm run check` fails on a new table that no spec names, also when
you used `generate:feature` without AI.

The AI picks the right skill by itself: `build-feature`, `next-task`, `review-change`, `fix-bug` or
`connect-system`. How they work, and how to add a rule of your own: [Working with AI agents](./docs/guide/ai-agents.md).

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

Any other server that runs Docker: [one image](./docs/guide/deployment.md#with-docker).

## Features

| Area | Included |
| --- | --- |
| **Accounts** | Sign-up, by invitation or open to everyone. Email verification, password reset, settings. [Second step and passkeys](./docs/guide/sign-in-security.md), off until you turn them on |
| **Single sign-on** | One click from another website of yours: Keycloak, Auth0, Entra, Laravel, WordPress, Next.js or Firebase |
| **Roles** | Tenant admin, Operator and Viewer. You choose what each one can do |
| **Tenants** | Every customer has their own people and data. Or one tenant only, with one switch |
| **Background tasks** | Work of seconds or hours, with progress, pause and try again. It goes on when people leave the page |
| **Timed jobs and live updates** | Work on a timer, and pages that change by themselves |
| **Payments** | Stripe (dollars, subscriptions) or Xendit (rupiah), chosen in the site settings |
| **Activity log** | Who did what, kept for 90 days |
| **Notifications** | A bell for invitations, changed roles and a changed password |
| **Platform pages** | For super admins: tenants, users, roles, site settings, error log, and looking at the site as someone else |
| **Error tracking** | An error ID for users, the failing line of code for you, and a report to paste into an AI |
| **Interface** | Tables, charts, forms, calendars, boards, file upload, PDF viewer, CSV import, signatures. For desktop and phone |
| **Writing** | An editor that saves by itself. Paste text with pictures from a website or Google Docs |
| **Other systems** | Call other systems and receive their messages safely. With a Python service to start from, and an API document at `/api/openapi.json` |
| **Public pages** | A homepage, forms without sign-in, two languages, a sitemap, and installing as an app |
| **Optional** | Email (SMTP) and file storage (Cloudflare R2) |

Not included: SAML, working offline, and more than one other website for single sign-on.

## Security

- Passwords are hashed with Argon2id.
- Every page, API route and server action checks access on the server. The open ones need a signature or a token, or are meant for everyone: the health check, error and speed reports, the API document and public forms, with a limit on how often.
- Sign-in, sign-up, password reset and the API are rate limited. A second step and passkeys can be turned on.
- Pages have security headers, with a Content Security Policy.
- Input is checked in the browser and again on the server.
- The error log removes passwords, tokens and email addresses.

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
| `npm run check` | The automatic tests. Run it before you push |
| `npm run generate:feature` | Writes a new list with its table, page, forms, access and tests |
| `npm run db:migrate` | Makes a migration after you change the database schema |

See [all commands](./docs/guide/getting-started.md#commands).

## Tests

Short tests run with every change. Long ones only when you ask.

### Automatic

The AI runs these by itself. Run them yourself before a push: nothing runs on GitHub.

| When | Command | Checks | Takes about |
| --- | --- | --- | --- |
| Every change | `npm run check` | Sign-in, permissions, data of tenants, forms, layout, code style, types, documents, safe packages | 1.5 minutes |
| A screen changed | `PAGES=/the/page npx playwright test pages` | That page is easy to use and fits a phone. Saves pictures in `test-results/pages` | 40 seconds |
| Sign-in, access or tenants changed | `npx playwright test auth` | Signing up, in and out in a real browser | 1 minute |

### On demand

The AI tells you which of these suit the change. Say "run it", or run it yourself.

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
