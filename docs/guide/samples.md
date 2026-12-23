# Samples

The menu has two groups with sample data. `/dashboard/samples` lists them all.

| Group | Pages |
| --- | --- |
| Sample components | **Buttons**, **Text**, **Headers and navigation**, **Cards, lists and carousel**, **Dialogs and panels**, **Inputs**, **Dates**, **Files**, **Messages**, **Tables**, **Charts**, **Steps and progress** |
| Sample pages | **Projects** (a complete feature with real rows, per workspace), **Multi-step form**, **Tickets**, **Calendar**, **Board**, **Import**, **File manager**, **Invoice**, **Signing**, **Inbox**, **Pricing**, **Record page**, **Forms**, **Protected page** |

## Use a sample

1. Open the sample that is closest to what you need.
2. Copy its folder from `src/app/dashboard/samples/` to `src/app/dashboard/<your-feature>/`.
3. Replace the made-up data with your own and add your permission check.

With an AI agent: "Build the orders page like the tables sample."

The protected page leads to "forbidden" for everyone at first, admins included.
To open it, tick **Open the protected sample page** for a role on the Roles page.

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

The database may keep unused permission rows. They give access to nothing. To
delete them:

```sql
DELETE FROM "Permission" WHERE key LIKE 'samples:%';
```

## Remove one sample

Delete its folder in `src/app/dashboard/samples/` and its entry in
`src/app/dashboard/samples/nav.ts`, and its name in the table above and in
`docs/ai/components.md`. For Projects also delete the `Project` model
and the `ownedProjects` line of `User` in `prisma/schema.prisma`, the `samples:projects` lines in
`src/lib/rbac/role-permissions.ts`, `src/app/api/samples` and `tests/unit/samples-projects.test.ts`,
then run `npm run db:migrate`.
