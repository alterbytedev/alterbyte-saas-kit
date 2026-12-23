---
read_when: API route, server action, sign-in, permissions, uploads, rows of a workspace, the activity log, notifications
---

# Backend and security

## Choose the entry point

| Need | Use |
| --- | --- |
| Show data on a page | Server component calling a service |
| A form or button in this app | Server action |
| Webhook, download, outside client, client-side paging | Route handler |

## Guards

Permissions are written `resource:action` and come from the pages in `src/config/nav.ts`. Admins give them to roles in the app.

| Where | Use |
| --- | --- |
| Page | `await requirePageAccess("/dashboard/admin")` as the first line, with the address from `nav.ts`. A page below it passes the same address |
| Page, extra permission | after that line: `await requireVerifiedAllPermissions("invoice:create")` |
| Server action | `withActionPermission(["admin:users"], async (user) => { ... })` |
| Route handler | `withPermissionAndRateLimit(["admin:users"], async (request, user) => { ... })` |
| Route handler, any signed-in user | `withAuthUserAndRateLimit(async (request, user) => { ... })` |

- The permission argument of the `with...` helpers is an **array**.
- Check permissions, never role names: admins add roles in the database. On the server use `getPermissionsForRoleAsync(user.role)` and pass a boolean to the client.
- Every guard except `requireAuth` needs a verified email.
- Failed page and action guards go to `/login`, `/verify-email` or `/forbidden`. Route handlers answer 401 or 403.

### Add a permission

1. Add it to the page in `src/config/nav.ts`: `permission` opens the page, `actions` lists the rest with their names. The type, the menu and the Roles page follow.
2. Guard the page, every action and every route. `tests/unit/pages.test.ts` checks the pages, nothing checks the actions.
3. `admin` gets it by itself. Add it in `src/lib/rbac/role-permissions.ts` only when another built-in role should start with it.
4. Never rename a key in use: saved roles point to it.

### Change users or roles

Any code that changes a user, a role or what a role allows runs inside
`changeAccess` from `src/lib/server/services/access.service.ts`, as
`src/lib/server/admin-actions.ts` does. It undoes a change that leaves nobody in charge.

- Before changing a person: `assertCanManageUser`. Before giving a role: `assertCanGive`. Nobody can give out or take over more access than they have; only `admin:site` stands above this.
- Never set someone else's password: whoever knows it can sign in as them and read their workspaces. Email a link with `sendResetLink` or `sendWelcomeLink` from `src/lib/server/account-links.ts`.
- Check `isEmailReady` before you say that an email is on its way. Send with `sendInBackground` when nobody waits for the result, never with `void`: the server may stop first.
- In the interface use `canManage` from `@/lib/rbac` to disable what the server would refuse.

## Route handlers

```ts
export const POST = withPermissionAndRateLimit(["project:create"], async (request, user) => {
  const parsed = parseBody(projectSchema, await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const workspace = await getActiveWorkspace(user);
  const project = await createProject(workspace.id, parsed.data);
  return NextResponse.json({ data: project }, { status: 201 });
});
```

- Success: `{ data }` or `{ data, total }`. Failure: `{ error: string }`. The client helpers `apiFetch` and `apiFetchList` depend on it.
- Status codes: 400 bad input, 401 signed out, 403 not allowed, 404 not found, 429 too many requests, 503 service not set up.
- A route with `[id]` takes the second argument of Next.js as the third of the handler: `async (request, user, { params }: { params: Promise<{ id: string }> }) => { const { id } = await params; ... }`.
- `params` is a promise: `const { id } = await params;`. Check ids of your own models with `validateCuid(id)`. User ids are not cuids.
- Lists get `_start`, `_end`, `_sort`, `_order` and `_search` from `useServerTable` (or `useCrudList` below it), and any extra `filters` you pass. `parseListQuery(params, SORT_FIELDS)` reads them safely. Check filters against allowed values too, and never pass anything else on to Prisma. After an action that changes the rows: `useRefreshList(resource)`.

## Server actions

Take `formData`, read it with `parseForm` and answer with an `ActionResult`. See
[forms.md](./forms.md). What to do with errors is in [errors.md](./errors.md).

## Rows that belong to a workspace

Plain `where: { id }` queries are **not** scoped: any
signed-in user could reach any row. Give the model a `workspaceId` (with
`onDelete: Cascade` and an index) and name it in every read, update and delete.

```ts
const workspace = await getActiveWorkspace(user); // @/lib/server/workspace
await prisma.project.updateMany({ where: { id, workspaceId: workspace.id }, data });
```

- Take the workspace from `getActiveWorkspace`, never from the form, the address or the request body. It checks membership on every request.
- Use the same code for personal and company data: a personal workspace has one member.
- An empty list of workspace rows offers the company when the person is in their personal workspace: `SwitchWorkspaceButton` in `src/components/dashboard/workspace` as the `action` of `EmptyState`.
- Switching the workspace needs no code in a page: the dashboard layout starts the page again with an empty `useCrudList` cache. Do not keep rows of a workspace outside it (a global store, `localStorage`).
- Only some members may do it: also check `hasWorkspaceRole(workspace.role, "admin")` (`owner`, `admin`, `member`). Company settings use `requireCompany(user, role)`.
- A setting of the person, the same in every workspace: use `userId` instead.
- A list that only grows (a log, history, events): page with a cursor, not `skip` and `count`. `listActivity` in `src/lib/server/services/activity.service.ts` is the example: an index with the order of the list, one row more than a page to know if there is a next one, and a row comparison for the cursor.
- Log every change of data of a company workspace with `logActivity` from `src/lib/server/services/activity.service.ts`, after it worked: `logActivity({ workspace, user }, "invoice.deleted", `deleted invoice ${number}`)`. Put it in the service that writes, so the form and the API are both covered, and let that service take `{ workspace, user }`. Never put passwords, tokens or whole records in the sentence. It does nothing for a personal workspace and never throws.
- Being an app-wide admin gives no access to workspace data. Do not add a way around it.
- Change members and invitations only through `workspace.service.ts`: it keeps an owner and one company per person.
- Tell people what others changed for them with `notify` from `src/lib/server/services/notification.service.ts`, after it worked: `notify([ownerId], { title: "You are now owner of Hull", href: "/dashboard/projects", workspaceId: workspace.id })`. Leave out the person who did it. `workspaceId` hides it from someone who left the workspace; leave it away only for the news that they left. `notifyManagers` tells the owners and admins, `notifyAddress` someone by email without saying whether they have an account. A question that can be answered elsewhere gets an `href` of its own, and `removeNotifications(href)` takes it back. Never put a link that signs in, or a secret, in it. The bell reads them through `/api/notifications` and `markNotificationsRead`.
- Only for things a person has to know or do. What everyone may look up later belongs in the activity log.
- Do not check first whether a value is taken or a row is in use: two requests at once both pass. Let the database refuse it and catch `isDuplicate` or `isStillUsed` from `src/lib/server/prisma-errors.ts`.
- Answer 404, not 403, when the row belongs to someone else. Test that a foreign id finds nothing.

## Sign-in and secrets

- Better Auth with Argon2, set up in `src/lib/server/better-auth.ts`. Extend it there. Never compare passwords or create sessions yourself. A password is only ever hashed by `hashPassword` in `src/lib/server/password.ts`.
- Site settings that an admin switches, such as public sign-up: read them with `getSiteConfig` from `src/lib/server/site-config.ts`, save with `saveSiteConfig`.
- Anyone can call `/api/auth/*` directly, without our forms. A rule for sign-up or sign-in belongs in `hooks.before` in that file, not only in the server action.
- Never send someone to an address from a link or form. After sign-in: `getPathAfterLogin`. Never show text from the address either.
- Never log passwords, tokens, reset links or `env` values.
- Limits on attempts are in `RATE_LIMITS` in `src/lib/server/rate-limit.ts` and counted in the database. `checkAuthRateLimit` covers the `/api/auth` paths, for forms and direct calls; the route helpers above include the API limit. Another action that can be abused: `checkRateLimit`.
- A page that loads something from an outside address (script, font, frame, request) needs that address in the Content-Security-Policy in `next.config.ts`. Add only the one address, never `*`.

## Files

- Upload through `putObject`, `getSignedUrlForKey` (private files), `getPublicUrl` (files everyone may see) and `deleteObject` in `src/lib/server/r2.ts`. Store the key in PostgreSQL, never the file.
- Read an upload with `readUpload` from `src/lib/server/file-check.ts`: it checks the size and the real type from the first bytes. Save it with the type it returns, never the one the browser sent. Build the key yourself; never use the file name as the path.
- Vercel refuses a body above 4.5 MB. Larger files need a signed address, so the browser sends them to the bucket directly.
