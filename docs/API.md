# API Reference

**Shipped in this template:** `GET /api/health` and the Better Auth catch-all at **`/api/auth/*`** (implementation: `src/app/api/auth/[...all]/route.ts`). Custom CRUD JSON routes appear after you run `npm run generate:resource <name>` (see [USER_GUIDE.md §15](../USER_GUIDE.md#15-consolidated-guide-api-reference)).

All JSON API routes use a consistent shape. Success: `{ data: T }` or `{ data: T[], total: number }`. Error: `{ error: string }`.

Authentication: Cookie-based session (Better Auth). Include credentials for same-origin requests.

## Health

### GET /api/health

No auth required.

**Response:** `{ status: "ok" }`

---

## Auth (`/api/auth/*`)

Better Auth handles sign-in, sign-up, session, OAuth callbacks, and other auth endpoints on this prefix. Example: **`POST /api/auth/sign-out`** invalidates the current session.

---

## Error Codes

| Status | Meaning |
|--------|---------|
| 400    | Validation error or invalid id format |
| 401    | Unauthenticated |
| 404    | Not found |
| 429    | Rate limited |
| 500    | Server error |
| 503    | Service not configured (e.g. R2) |

---

**Custom CRUD:** Add authenticated JSON APIs under `src/app/api/<resource>/` (see `npm run generate:resource` in [USER_GUIDE.md §14](../USER_GUIDE.md#14-consolidated-guide-adding-features)). Default generated list handlers are **global** per resource; scope by `userId` for per-user data ([USER_GUIDE.md §17](../USER_GUIDE.md#17-ownership-and-scoped-data)).
