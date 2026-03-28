# API Reference

All API routes return JSON. Success: { data: T } or { data: T[], total: number }. Error: { error: string }.

Authentication: Cookie-based session (Better Auth). Include credentials for same-origin requests.

## Health

### GET /api/health

No auth required.

**Response:** { status: "ok" }

---

## Auth

### POST /api/auth/sign-out

Invalidates the current session (Better Auth sign-out).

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

**Custom CRUD:** Add authenticated JSON APIs under `src/app/api/<resource>/` (see `npm run generate:resource` in [USER_GUIDE.md §14](../USER_GUIDE.md#14-consolidated-guide-adding-features)). Default generated list handlers are **global** per resource; scope by `userId` / `tenantId` for multi-tenant data ([USER_GUIDE.md §17](../USER_GUIDE.md#17-consolidated-guide-multi-tenant--ownership)).
