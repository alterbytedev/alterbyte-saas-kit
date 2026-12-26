# Getting started

## Run it on your computer

The steps are in the [README](../../README.md#start-on-your-computer): one script for Ubuntu and Debian, or by
hand. `scripts/install-dev.sh` keeps your `.env` and your data when you run it again, also after a restart
of the computer.

- **Settings first.** `npm install` reads `.env`, so make that file before it.
- **PostgreSQL of your own?** Put its address in `DATABASE_URL`. The script then leaves Docker out.
- **Port 5432 in use?** The script takes 5433. By hand: `DB_PORT=5433` in `.env`, and the same port in `DATABASE_URL`.

## Settings

Set these in `.env` on your computer, and [where the site runs](./deployment.md) when you deploy.
The app checks them when it starts and names any that are missing.

| Variable | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Address of the PostgreSQL database |
| `BETTER_AUTH_SECRET` | Yes | Secret that signs sessions and email links, at least 32 characters. The example text is refused. Changing it signs everyone out |
| `APP_URL` | When deployed | Public address, without a slash at the end. Used in email links. On Vercel, a missing or `localhost` address becomes the production domain (on Preview, the address of the branch). Set it when the site has several domains |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | When deployed | First super admin, with a first tenant. Created by the first build |
| `BETTER_AUTH_URL` | No | Only if sign-in runs on another address than `APP_URL` |
| `CRON_ENABLED` | No | `true` by default: timed jobs run in this server, see [Background tasks](./background-tasks.md#timed-jobs). `false` on all but one server when several run the app |
| `CRON_SECRET` | On Vercel | Lets Vercel start the timed jobs. Make one with `openssl rand -hex 32` |
| `DB_PORT` | No | Only on your computer: port of the PostgreSQL in Docker, `5432` when left out |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | For email | While developing without them, emails are printed in the terminal. A deployed site needs them: people cannot verify their email or get a reset link otherwise. `SMTP_FROM` is the sender, on a domain that your mail service has verified |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | For files | Cloudflare R2 storage |
| `R2_PUBLIC_URL` | No | Public address of the bucket |
| `SSO_NAME`, `SSO_ISSUER`, `SSO_CLIENT_ID`, `SSO_CLIENT_SECRET`, `SSO_LOGIN_URL`, `SSO_PUBLIC_KEY`, `SSO_JWKS_URL` | For single sign-on | Which ones, and what to do in the other website: [Single sign-on](./single-sign-on.md) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `XENDIT_SECRET_KEY`, `XENDIT_CALLBACK_TOKEN` | For payments | The keys of the provider you chose in the site settings: [Payments](./payments.md) |
| `AUTOMATION_URL`, `AUTOMATION_SECRET` | For a Python service | Where it is and the secret both sides have: [Other systems](./other-systems.md#start-the-python-service) |

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run build` | Updates the database, creates the admin, builds for production |
| `npm run start` | Starts the built app |
| `npm run check` | The automatic tests, before a push |
| `npm run check:full` | All tests and a production build, before a new version goes online. Takes about 11 minutes |
| `npm run lint`, `npm run typecheck` | Code style, types |
| `npm run audit:check` | Fails on a high or critical security problem in a package. Exceptions are in `scripts/audit.mjs`, with a reason and an end date |
| `npm test`, `npm run test:e2e` | Tests, see [Testing](./testing.md) |
| `npm run test:automation` | Tests of the Python service, see [Other systems](./other-systems.md) |
| `npm run speed` | Measures every page and function, see [Testing](./testing.md#speed) |
| `npm run compare <file>` | Compares ways to write something, see [Testing](./testing.md) |
| `npm run db:setup` | Creates tables and the local admin |
| `npm run db:generate`, `npm run db:push`, `npm run db:seed` | The Prisma client, a quick try of a schema change without a migration, and only the admin |
| `npm run db:deploy` | Applies new migrations, part of `npm run build` |
| `npm run db:migrate` | Makes a migration after you change `prisma/schema.prisma` |
| `npm run docs:sync` | Updates the list of AI rule files in `AGENTS.md`, and the copy of the [skills](./ai-agents.md#skills) for Claude |
| `npm run generate:feature <name> <fields>` | A new list of records with its table, page, forms, permissions and tests, see [the developer guide](./developer-guide.md#add-a-list-people-can-edit) |
| `npm run generate:spec <name>` | New [feature spec](../specs/README.md), with a file for its tasks |

## Go online

On your own server or on Vercel: [Deployment](./deployment.md).

## Problems

| Problem | Try |
| --- | --- |
| Cannot connect to the database | Is PostgreSQL running, and is `DATABASE_URL` right? Hosted databases often need `?sslmode=require` |
| Build stops with `P1002` and "advisory lock" | Another build is changing the same database right now. Deploy again when it is done |
| `P3005` or "We need to reset" on your computer | The database was made without migrations, by an older `db:setup` or `db:push`. `npx prisma migrate reset` starts again and **deletes your local data** |
| "Invalid environment variables" | Set the ones it lists in `.env` |
| Sign-in fails on a deployed site | Are `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `BETTER_AUTH_SECRET` and `APP_URL` set there? Deploy again after changing them |
| Admin password is lost | Use "Forgot password" (needs `SMTP_*`). Without email, delete that user in the database and deploy again |
| "Too many attempts" | Wait 15 minutes, or empty the `RateLimit` table in your local database |
| Port 3000 is in use | Is it this app, in the background? `screen -ls`. Otherwise `npm run dev -- -p 3001` |
| `argon2` does not install | Install build tools: `build-essential` on Ubuntu, Xcode tools on macOS |
| No email arrives | Without `SMTP_*`, look in the terminal. Deployed: look under **Errors** in the dashboard. "Domain is not verified" is about the domain in `SMTP_FROM`. Deploy again after changing a setting |
| Links in emails lead to `localhost` | Set `APP_URL` to the public address and deploy again |
| "Something went wrong" in the app | Search the error ID under **Errors**, see [Errors](./errors.md) |
