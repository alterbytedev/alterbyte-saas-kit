---
read_when: API route, server action, sign-in, single sign-on, permissions, uploads, rows of a tenant, the activity log, notifications
---

# Backend and security

## Choose the entry point

| Need | Use |
| --- | --- |
| Show data on a page | Server component calling a service |
| A form or button in this app | Server action |
| Download, outside client, client-side paging | Route handler |
| Calling another system, or a message from one (webhook) | `callSystem` or `defineEvent`, see [other-systems.md](./other-systems.md) |

## Guards

Permissions are written `resource:action` and come from the pages in `src/config/nav.ts`. A person has one role in their tenant (`admin`, `operator`, `viewer`; a higher one has all of a lower one), and may be a super admin of the platform. Permissions of the platform start with `platform:`.

| Where | Use |
| --- | --- |
| Page | `await requirePageAccess("/dashboard/tenant")` as the first line, with the address from `nav.ts`. A page below it passes the same address |
| Page, extra permission | after that line: `await requireVerifiedAllPermissions("invoice:create")` |
| Server action | `withActionPermission(["platform:users"], async (user) => { ... })` |
| Route handler | `withPermissionAndRateLimit(["platform:users"], async (request, user) => { ... })` |
| Route handler, any signed-in user | `withAuthUserAndRateLimit(async (request, user) => { ... })` |

- The permission argument of the `with...` helpers is an **array**.
- Check permissions, never role names: super admins change what a role can do. On the server use `getPermissions(user)` from `src/lib/server/permissions.ts` and pass a boolean to the client.
- Every guard except `requireAuth` needs a verified email. The guards with a permission also need a tenant, except for a super admin: without one, pages go to `/welcome` and routes answer 403.
- Failed page and action guards go to `/login`, `/verify-email` or `/forbidden`. Route handlers answer 401 or 403.

### Add a permission

1. Add it to the page in `src/config/nav.ts`: `permission` opens the page, `from` is the lowest role that has it, `actions` lists the rest, each with a `label` that makes sense on its own and a `from`. The type, the menu, the Roles page and `RoleGuide` on the Tenant page follow. A page for super admins gets `platform: true` and an address below `/dashboard/platform`.
2. Guard the page, every action and every route. `tests/unit/pages.test.ts` checks the pages, and `tests/unit/access.test.ts` that every action and route asks and every query of a tenant table names the tenant. Neither knows whether it is the right permission.
3. Reading is usually `from: "viewer"`, changing `"operator"`, settings and people `"admin"`. A viewer gets no action by default.
4. Never rename a key in use: what super admins changed points to it. Only differences from `nav.ts` are saved, in `RoleAccess`.

### Change users or roles

Every check that asks what someone may do ends in `getPermissions`. Do not add
another way.

- A change that is only allowed while something stays true ("one admin is left") runs in `changeWithRules` from `src/lib/server/rules.ts`, **inside the service function**, so no caller can forget it. Throw `RuleError` with a message for the user; `showRules` from `action-helpers.ts` makes it the answer of the action. `setSuperAdmin` in `user.service.ts` is the example.
- What a role can do: `readRoleLevels` and `saveRoleLevels` from `role.service.ts`, one lowest role per permission. In the browser: `getRoleLevels`, `setRoleLevel` and `ROLE_GROUPS` from `@/lib/rbac`.
- A choice of role in a form: `RoleChoices` in `src/components/dashboard/tenant`, which says what each role is for. Never a bare list of names.
- Never set someone else's password: whoever knows it can sign in as them and read their data. Email a link with `sendResetLink` or `sendWelcomeLink` from `src/lib/server/account-links.ts`.
- Check `isEmailReady` before you say that an email is on its way. Send with `sendInBackground` when nobody waits for the result, never with `void`: the server may stop first.

## Route handlers

```ts
export const POST = withPermissionAndRateLimit(["project:create"], async (request, user) => {
  const parsed = parseBody(projectSchema, await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const tenant = await getActiveTenant(user);
  const project = await createProject(tenant.id, parsed.data);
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

## Rows that belong to a tenant

Plain `where: { id }` queries are **not** scoped: any
signed-in user could reach any row. Give the model a `tenantId` (with
`onDelete: Cascade` and an index) and name it in every read, update and delete.

```ts
const tenant = await getActiveTenant(user); // @/lib/server/tenant
await prisma.project.updateMany({ where: { id, tenantId: tenant.id }, data });
```

- Take the tenant from `getActiveTenant`, never from the form, the address or the request body. It reads the membership on every request. `findTenant(userId)` is the same for places without a guard, where it may be null.
- Works for one tenant and many: always store and query `tenantId`, also when the app has a single tenant. Do not ask `isMultiTenant` (`src/lib/server/site-config.ts`) in a feature; only what adds, deletes, names or leaves a tenant differs, and that is done.
- Words: write texts that are true in both ("Ask an admin", not "Ask your tenant admin"). For a role or page name use `readTenantWords()` on the server and `useTenantWords()` in client components, from `src/lib/tenant-words.ts`, and `getPageName` for a label from `nav.ts`.
- Who joins the only tenant, and switching: `src/lib/server/services/tenancy.service.ts`. A new way to make accounts calls `addToOnlyTenant` in the same transaction.
- A person is in one tenant, and the database refuses a second. Do not build a switcher.
- Only some roles may do it: that is a permission, not a check of the role. Who manages whom is one rule: `getRolesBelow(rank)` from `@/lib/rbac`, checked by `assertBelow` in `tenant.service.ts` inside each change to people and invitations. The order is `RANKS`: super admin, admin, operator, viewer. Creating and deleting a tenant is only for super admins.
- Do not keep rows outside the page (a global store, `localStorage`): someone can leave and join another tenant in the same browser.
- A setting of the person: use `userId` instead.
- A list that only grows (a log, history, events): page with a cursor, not `skip` and `count`. `listActivity` in `src/lib/server/services/activity.service.ts` is the example: an index with the order of the list, one row more than a page to know if there is a next one, and a row comparison for the cursor.
- Log every change of data with `logActivity` from `src/lib/server/services/activity.service.ts`, after it worked: `logActivity({ tenant, user }, "invoice.deleted", `deleted invoice ${number}`)`. Put it in the service that writes, so the form and the API are both covered, and let that service take `{ tenant, user }`. Never put passwords, tokens or whole records in the sentence. It never throws.
- Being a super admin gives no access to the data of a tenant they are not in, only to its name and members. Show a person with `words.roles[rank]`, not with their role, so a super admin is seen as one. Do not add a way around it.
- Change members and invitations only through `tenant.service.ts`: it keeps an admin.
- Tell people what others changed for them with `notify` from `src/lib/server/services/notification.service.ts`, after it worked: `notify([ownerId], { title: "You are now owner of Hull", href: "/dashboard/projects", tenantId: tenant.id })`. Leave out the person who did it. `tenantId` hides it from someone who left; leave it away only for the news that they left. `notifyManagers` tells the tenant admins, `notifyAddress` someone by email without saying whether they have an account. A question that can be answered elsewhere gets an `href` of its own, and `removeNotifications(href)` takes it back. Never put a link that signs in, or a secret, in it. The bell reads them through `/api/notifications` and `markNotificationsRead`.
- Only for things a person has to know or do. What everyone may look up later belongs in the activity log.
- Do not check first whether a value is taken: two requests at once both pass. Let the database refuse it and catch `isDuplicate` from `src/lib/server/prisma-errors.ts`. The action answers `fieldError("number", "...")`, which is `{ error, fieldErrors: { number: "..." } }`.
- Answer 404, not 403, when the row belongs to someone else. Test that a foreign id finds nothing.

### Change the database

After a change to `prisma/schema.prisma`: `npm run db:migrate -- --name what_changed`, then `npx prisma generate`.

It answers "the environment is non-interactive"? It wants to ask something, mostly because the change can
lose data or fail on rows that are there, and an agent has no terminal to answer in. Think about the warning above that
line first. Then write the migration without the question, and read the SQL before you apply it:

```bash
folder=prisma/migrations/$(date -u +%Y%m%d%H%M%S)_what_changed && mkdir "$folder"
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script -o "$folder/migration.sql"
npx prisma migrate deploy && npx prisma generate
```

Never edit a migration that ran already, and never `migrate reset` a database without asking.

## Sign-in and secrets

- Better Auth with Argon2, set up in `src/lib/server/better-auth.ts`. Extend it there. Never compare passwords or create sessions yourself. A password is only ever hashed by `hashPassword` in `src/lib/server/password.ts`.
- Site settings that a super admin switches, such as public sign-up: read them with `getSiteConfig` from `src/lib/server/site-config.ts`, save with `saveSiteConfig`. Whether an address may sign up: `isSignupAllowed(email)`, because invited people always may.
- Anyone can call `/api/auth/*` directly, without our forms. A rule for sign-up or sign-in belongs in `hooks.before` in that file, not only in the server action.
- Single sign-on: [the guide](../guide/single-sign-on.md) says how it works. The other website is a provider of Better Auth (`getSsoProvider` in `sso-provider.ts`), so `state` and PKCE protect it. Its tokens are only read by `readSignInToken` and `readLogoutToken` in `sso-tokens.ts`, never with `decodeJwt` first. Who may come in is decided by `getRefusal` in `sso.service.ts` alone. Never take a role, a tenant or super admin from the other website.
- Link to `/sso` with a plain `<a>`: `Link` opens addresses ahead of time, and this one starts a sign-in.
- Never send someone to an address from a link or form. After sign-in: `getPathAfterLogin`. Never show text from the address either.
- Never log passwords, tokens, reset links or `env` values.
- Limits on attempts are in `RATE_LIMITS` in `src/lib/server/rate-limit.ts` and counted in the database. `checkAuthRateLimit` covers the `/api/auth` paths, for forms and direct calls; the route helpers above include the API limit. Another action that can be abused: `checkRateLimit`.
- A page that loads something from an outside address (script, font, frame, request) needs that address in the Content-Security-Policy in `next.config.ts`. Add only the one address, never `*`.

## Second step, passkeys and looking as someone else

- Both are **off** until an admin switches them on in Site settings (`twoFactorEnabled`, `passkeyEnabled` in `SiteConfig`). The check is in `hooks.before` in `better-auth.ts`: a new second step or a new passkey is refused while it is off. People who already have a second step keep needing it, so an admin cannot lock them out.
- Second step: the better-auth `twoFactor` plugin. Sign-in with the password goes on to `/login/two-factor` (`verifyTwoFactor` in `auth-actions.ts`): six digits are a code of the app, anything else is a backup code. Paths that ask for the own password again share one limit (`ASKS_PASSWORD` in `rate-limit.ts`). The account settings show it with `SecuritySettings`.
- Passkeys: the `passkey` plugin from `@better-auth/passkey`. Its origin and name come from `BETTER_AUTH_URL` and `siteConfig`. The sign-in button is `PasskeyButton`.
- The browser side is `authClient` in `src/lib/auth-client.ts`. Use it only in client components; the server decides what is allowed.
- Looking as someone else (impersonation): `impersonation()` in `impersonation.ts`. Only a super admin starts it, never as another super admin, and each start is in the activity log of the tenant (`member.impersonated`). The signed cookie `impersonator` holds the session of the super admin **and** the one it was made for: it is worth nothing in any other session. Signing out ends both. Nobody can change a passkey or second step of someone else this way. `ImpersonationBanner` shows above every dashboard page while it runs.

## Files

- Upload through `putObject`, `getSignedUrlForKey` (private files), `getPublicUrl` (files everyone may see) and `deleteObject` in `src/lib/server/r2.ts`. Store the key in PostgreSQL, never the file.
- Read an upload with `readUpload` from `src/lib/server/file-check.ts`: it checks the size and the real type from the first bytes. Save it with the type it returns, never the one the browser sent. Build the key yourself; never use the file name as the path.
- Text with pictures, and a picture from another website: [rich-text.md](./rich-text.md). Never `fetch` an address that a user gave; `fetchPicture` is the safe way.
- Vercel refuses a body above 4.5 MB. Larger files need a signed address, so the browser sends them to the bucket directly.

## Live updates

Send a message to the browsers that watch a page with `publish` from `src/lib/server/live.ts`, after the change
is saved. A route that streams uses `liveStream(request, channel)` in the same file, guarded like any route.
In the browser, `useLiveUpdates(url, onMessage, onReconnect)` from `src/hooks/use-live-updates.ts` reconnects by itself; read again in `onReconnect`, because messages in between are gone. The
bus lives in one server process: with several servers, move it to PostgreSQL LISTEN/NOTIFY or a broker first.
The sample is `survey` (the answers page refreshes when a new one arrives).
