# Samples

The menu has two groups with made-up data. `/dashboard/samples` lists them all.

| Group | Pages |
| --- | --- |
| Sample components | Buttons, text, headers and navigation, cards and carousel, dialogs, inputs, messages, tables, charts, steps |
| Sample pages | Form in steps, tickets, record page, forms, protected page |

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

This deletes the sample pages, their menu entries, the `samples:protected`
permission, this guide, the notes about samples in other documents and the
command itself. The components in `src/components/ui` stay.

Then check and commit:

```bash
npm run typecheck && npm test -- --run
git diff --stat
```

Changed your mind before committing? `git restore .` brings everything back
(and drops your other uncommitted changes, so commit those first).

The database may keep an unused permission row. It gives access to nothing. To
delete it:

```sql
DELETE FROM "Permission" WHERE key = 'samples:protected';
```

## Remove one sample

Delete its folder in `src/app/dashboard/samples/` and its entry in
`src/app/dashboard/samples/nav.ts`. For `protected`, also delete the lines
between the `samples:start` and `samples:end` marks in
`src/lib/rbac/permissions.ts`.
