# Samples

The menu has two groups with sample data. `/dashboard/samples` lists them all.

| Group | Pages |
| --- | --- |
| Sample components | **Buttons**, **Text**, **Headers and navigation**, **Cards, lists and carousel**, **Dialogs and panels**, **Inputs**, **Writing**, **Dates**, **Files**, **Messages**, **Tables**, **Charts**, **Steps and progress**, **Components** (accordion, star rating, banner) |
| Public pages | **Customer survey** (a public form without sign-in, its answers for the team) |
| Sample pages | **Projects** (a complete feature with real rows, per tenant), **Multi-step form**, **Infinite scroll** (a list that loads as you scroll), **Article** (write, paste text with pictures, preview), **Background tasks**, **Other systems** (a question, long work and news, with Python), **Tickets**, **Calendar**, **Board**, **Import**, **File manager**, **Invoice**, **Signing**, **Inbox**, **Pricing**, **Record page**, **Forms**, **Payments** (plans and the payments of the tenant), **Protected page** |

## The dashboard

`/dashboard` opens with a sample too: a finished dashboard of a made-up company,
built only from the components in `src/components/ui`. The button at the top right
leads to the real page behind it: the platform figures for super admins, and "Your
access" for everyone else. **Overview** in the menu leads back.

To make it yours:

1. Move the folder `src/app/dashboard/samples/overview` into `src/components/dashboard`, rename `SampleOverview`, and take the "Sample data" badge out.
2. In `src/app/dashboard/page.tsx`, import it from there and take away the lines with `samples:start` and `samples:end`, so `npm run samples:remove` leaves it alone.
3. Take out the blocks you do not need. Each is a file of its own.
4. Replace `data.ts` one part at a time with a service in `src/lib/server/services` that returns the same shape, and pass that to the block as a prop.

With an AI agent: "Make the sample dashboard ours, with the orders and invoices we have."

Not moved? Then `npm run samples:remove` takes it away, and `/dashboard` shows the real page.

## Use a sample

1. Open the sample that is closest to what you need.
2. Copy its folder from `src/app/dashboard/samples/` to `src/app/dashboard/<your-feature>/`.
3. Replace the made-up data with your own and add your permission check.

With an AI agent: "Build the orders page like the tables sample."

The protected page opens from Operator on, and leads viewers to
"forbidden". Only tenant admins can use its button. Change both on the Roles page to see
what happens.

Do not import from the samples folder in your own pages, or removing it will
break them.

## Remove all samples

When your product is ready:

```bash
npm run samples:remove
```

This deletes the sample pages, their menu entries, their permissions, this guide, the notes about samples in other documents and the
command itself. The components in `src/components/ui` stay.

Then drop the table of the Projects sample, check and commit:

```bash
npm run db:migrate
npm run typecheck && npm test -- --run
git diff --stat
```

Changed your mind before committing? `git restore .` brings everything back
(and drops your other uncommitted changes, so commit those first).

What you changed for the samples on the Roles page may stay in the database. It
gives access to nothing, and goes the next time you save that page.

## Remove one sample

Delete its folder in `src/app/dashboard/samples/` and its entry in
`src/app/dashboard/samples/nav.ts`, and its name in the table above and in
`docs/ai/components.md`. For Projects also delete the `Project` model
and the `ownedProjects` line of `User` in `prisma/schema.prisma`, `src/app/api/samples` and `tests/unit/samples-projects.test.ts`,
then run `npm run db:migrate`. For the Customer survey also delete `src/app/survey`, the `SurveyResponse` model and its tests. For Background tasks also delete its lines in `src/config/background-tasks.ts` and `tests/e2e/tasks.spec.ts`. For Other systems also delete its lines there and in `src/config/webhooks.ts`, and `tests/e2e/systems.spec.ts`. For Writing or Article also delete `tests/e2e/editor.spec.ts`, which writes on both.
