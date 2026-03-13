# API Reference

All API routes return JSON. Success: `{ data: T }` or `{ data: T[], total: number }`. Error: `{ error: string }`.

Authentication: Cookie-based session (Lucia). Include credentials for same-origin requests.

> Products, Customers, External Data, and File Upload APIs power the Example Features pages under `/dashboard/example-features`. Run `npm run remove:examples` to delete the bundled demo (nav, pages, APIs, services, docs) once you build your own experience.

## Health

### GET /api/health

No auth required.

**Response:** `{ status: "ok" }`

---

## Auth

### POST /api/auth/logout

Invalidates the current session and redirects to `/login`.

---

## Products

Base path: `/api/products`

All product endpoints require authentication and are rate-limited (100 req/15 min per IP).

### GET /api/products

List products with pagination and sort.

**Query params:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| _start | number | 0 | Skip (offset) |
| _end | number | 10 | End index (take = _end - _start) |
| _sort | string | createdAt | Sort field (createdAt, name) |
| _order | string | desc | asc or desc |
| _search | string | - | Filter by name (contains, case-insensitive) |

**Response:** `{ data: Product[], total: number }`

### POST /api/products

Create a product.

**Body:** `{ name: string, description?: string }`

**Response:** `{ data: Product }`

### GET /api/products/[id]

Get a single product. `id` must be a valid CUID.

**Response:** `{ data: Product }` or 404

### PUT /api/products/[id]

Update a product.

**Body:** `{ name: string, description?: string }`

**Response:** `{ data: Product }` or 404

### PATCH /api/products/[id]

Alias for PUT.

### DELETE /api/products/[id]

Delete a product.

**Response:** `{ data: null }` or 404

---

## Customers

Base path: `/api/customers`

Same auth and rate limits as products.

### GET /api/customers

List customers. Supports _start, _end, _sort, _order, _search (by name).

**Response:** `{ data: Customer[], total: number }`

### POST /api/customers

Create a customer.

**Body:** `{ name: string, email: string, city: string, companyName: string }`

**Response:** `{ data: Customer }`

### GET /api/customers/[id]

Get a single customer.

**Response:** `{ data: Customer }` or 404

### PUT /api/customers/[id]

Update a customer.

**Response:** `{ data: Customer }` or 404

### DELETE /api/customers/[id]

Delete a customer.

**Response:** `{ data: null }` or 404

---

## External Data

### GET /api/external-data

Requires auth. Proxies to `EXTERNAL_API_URL` with optional `EXTERNAL_API_TOKEN` Bearer header. This endpoint is part of the Example Features demo and mirrors the data shown at `/dashboard/example-features/external-data`. See [docs/EXTERNAL_API_TOKEN.md](./EXTERNAL_API_TOKEN.md) for the sample configuration (removed by `npm run remove:examples`).

**Response:** `{ data: unknown }`

---

## File Upload

### POST /api/upload

Requires auth. Multipart form with `file` field. Max 5MB. Allowed: JPEG, PNG, WebP, PDF.

Requires R2 to be configured. Returns 503 if not configured. This endpoint supports the `/dashboard/example-features/upload` page powered by `FileUploadExample`. Run `npm run remove:examples` to drop this API when you no longer use the demo.

**Response:** `{ data: { key: string, url: string } }`

---

## Error Codes

| Status | Meaning |
|--------|---------|
| 400 | Validation error or invalid id format |
| 401 | Unauthenticated |
| 404 | Not found |
| 429 | Rate limited |
| 500 | Server error |
| 503 | Service not configured (e.g. R2) |
