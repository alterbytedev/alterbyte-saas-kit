This is a [Next.js](https://nextjs.org) SaaS boilerplate with authentication, dashboard, and CRUD features.

## Features

- **Auth**: Login, signup, logout with Lucia + Argon2. Role-based access (admin, user, editor, approval1, approval2)
- **Dashboard**: Vercel-style layout with sidebar, navbar, metric cards, activity table
- **Customer CRUD**: Zod + React Hook Form CRUD for customers (name, city, email, company name)
- **External API**: Server-side fetch from configurable REST API with optional Bearer token
- **Sample pages**: Protected routes for any user, editor-only, approval1-only

## Getting Started

1. Copy `.env.example` to `.env` and configure `DATABASE_URL`
2. Run migrations and seed (creates default admin in development):

```bash
npm run db:setup
# or: npx prisma generate && npx prisma db push && npm run db:seed
```

3. Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Development**: A default admin is created when you run `npm run db:seed` (with `NODE_ENV=development`). Login with `admin@admin.com` / `admin123`. Change it via Dashboard → Administrator.

## External API Token

For the external data page, see [docs/EXTERNAL_API_TOKEN.md](docs/EXTERNAL_API_TOKEN.md) for safe token storage instructions.

## Testing

```bash
# Unit tests
npm test

# E2E tests (requires: npx playwright install)
npm run test:e2e
```

This project uses [Geist](https://vercel.com/font) for typography.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
