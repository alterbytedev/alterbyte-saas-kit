# alterbyte-saas-kit

A starting point for business web apps: sign-in, roles and permissions, user
management, and a dashboard with ready-made tables, charts and forms.

Built with Next.js 16, React 19, TypeScript, PostgreSQL with Prisma, Better Auth,
Tailwind CSS and shadcn/ui.

## Start

You need Node.js 22 and PostgreSQL (or Docker: `docker compose up -d db`).

```bash
npm install
cp .env.example .env    # set DATABASE_URL and BETTER_AUTH_SECRET
npm run db:setup
npm run dev
```

Open http://localhost:3000 and sign in with `admin@admin.com` and `admin123`
(local only). Details, settings and deployment are in
[Getting started](./docs/guide/getting-started.md).

## What you get

- Sign-up, sign-in, email check and password reset
- Roles and permissions that admins can change in the app
- User management and site settings
- A personal workspace for everyone, company workspaces with invitations, and an activity log for each company
- Forms with checks in the browser and on the server, from one set of rules
- An error log with the line of code, and a report to paste into an AI
- Components for tables, charts, steps, forms, dialogs and more, on phone and desktop
- Optional email (SMTP) and file storage (Cloudflare R2)

Not included: billing.

<!-- samples:start -->
## Samples

After signing in, open **All samples** in the menu for every component and finished example pages. When
your product is ready, remove them all with `npm run samples:remove`.
[More about samples](./docs/guide/samples.md)
<!-- samples:end -->

## Documentation

| For | Start at |
| --- | --- |
| People | [docs/README.md](./docs/README.md) |
| AI agents | [AGENTS.md](./AGENTS.md) |
| Contributors | [CONTRIBUTING.md](./CONTRIBUTING.md) |

## License

[MIT](./LICENSE)
