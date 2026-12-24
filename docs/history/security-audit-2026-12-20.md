# Security Audit Log — 2026-12-20

Audit dependency dan perbaikan vulnerability pada `alterbyte-saas-kit`.
Status: perubahan **belum di-commit** (menunggu persetujuan).

## Ringkasan

| | Critical | High | Moderate | Low | Total |
|---|---|---|---|---|---|
| Sebelum | 5 | 18 | 26 | 1 | **50** |
| Sesudah | 0 | 0 | 0 | 0 | **0** |

`npm audit`: `found 0 vulnerabilities`.

## Perubahan dependency

Versi terpasang sebelum → sesudah (dari `npm ls`):

| Paket | Sebelum | Sesudah | Catatan |
|---|---|---|---|
| next | 16.3.0 | 16.5.3 | Critical RCE (Image Optimization, next/og, use cache, Windows), SSRF, DoS |
| better-auth | 1.7.2 | 1.7.31 | Critical: OAuth state dipakai sebagai magic link (GHSA-965c-763c-88jm); High: OAuth proxy sign-in sebagai user lain (GHSA-r4xp-prcw-77qf) |
| vite | 8.2.2 | 8.4.4 | Critical: RCE pada dev server jaringan (GHSA-p4f5-76q4-ffq7); launch-editor |
| nodemailer | 9.0.5 | 10.6.8 | Major bump. High: DoS addressparser (GHSA-2x7j-588g-ccc2, GHSA-v53p-9fqp-m79j); bypass validasi domain penerima |
| zod | 3.25.76 | 4.6.7 | Major bump. High: memory exhaustion (GHSA-mrhx-c7xc-m3w5). Rilis 3.x tidak punya perbaikan |
| prisma, @prisma/config | 7.10.0 | 7.10.1 | High (via `effect`, lihat override) |
| wrangler | 4.126.0 | 4.176.0 | High (rantai miniflare/undici) |
| shadcn | 4.1.1 | 4.24.1 | High (rantai dotenvx/execa) |
| vitest, @vitest/coverage-v8 | 4.1.2 | 4.1.12 | Moderate: path traversal via @vitest/mocker (GHSA-82fw-gwwq-j7x9) |
| @opennextjs/cloudflare | 1.20.2 | 1.21.2 | Moderate: via terser |
| effect (transitif) | 3.20.0 | 3.22.6 | **Override baru.** High: ReDoS (GHSA-7589-6fvf-x4pw) |
| terser (transitif) | 5.x | 5.51.4 | **Override baru.** Moderate: kebocoran sourcesContent (GHSA-6jpm-p5cq-9q44) |

Berkas yang berubah: `package.json`, `package-lock.json`.

Override baru di `package.json`:
```json
"effect": "^3.22.6",
"terser": "^5.51.4"
```

## Perubahan kode

Migrasi Zod 4: properti `ZodError.errors` diganti `ZodError.issues`.

- `src/lib/server/auth-actions.ts`: 5 tempat
- `src/lib/server/platform-actions.ts`: 5 tempat
- `src/lib/server/api-helpers.ts`: 1 tempat

Total 11 pemanggilan, semuanya `parsed.error.errors[0]` → `parsed.error.issues[0]`.
Tanpa perubahan lain di kode aplikasi.

## Verifikasi

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| `npm audit` | 50 temuan | 0 |
| `npx tsc --noEmit` | 0 error | 0 error |
| `npx vitest run` | 57/57 lulus | 57/57 lulus |
| `npx next build` | — | berhasil |
| `npm ci --ignore-scripts` | — | berhasil |
| `npx eslint .` (src/) | 1 warning (pre-existing, `AdminRolesPanel.tsx`) | 1 warning (sama), 0 error |

Catatan lint: error ESLint yang tersisa (65) semuanya di `.open-next/` (output build yang ter-track di git) dan `src/generated/` (hasil `prisma generate`). Bukan dari perubahan ini.

Build dijalankan dengan env dummy (`DATABASE_URL`, `APP_URL`, `BETTER_AUTH_SECRET`). `.env` tidak dibuat.

**Belum dijalankan:**
- Playwright E2E (butuh database)
- `opennextjs-cloudflare build`
- `npm run check`

## Temuan yang sudah ada sebelumnya (belum diperbaiki)

1. **Lockfile punya symlink rusak untuk override `node-domexception`.**
   - Entry `node_modules/node-domexception` di lockfile menunjuk ke `.../fetch-blob/scripts/npm-overrides/...` (di HEAD asli) atau `.../formdata-node/scripts/...` (setelah resync). Path-nya tidak ada.
   - Akibatnya `npm install` dan `npm update` crash dengan `Cannot read properties of null (reading 'edgesOut')`. Install dilakukan dengan `--legacy-peer-deps`, dan `npm ci` setelahnya tetap jalan.
   - Perbaikan yang disarankan: tentukan ulang target override `file:` ke path yang benar, atau hapus override kalau tidak dibutuhkan. Perlu keputusan kamu karena alasan override ini tidak ada di repo.

2. **`.open-next/` ter-track di git** (77 file output build). Berisi file lint error dan kode bundle lama. Sebaiknya dihapus dari git dan ditambahkan ke `.gitignore`.

3. **Dependency outdated yang belum diupdate** (update dalam rentang semver belum bisa diterapkan karena bug #1). Sekitar 30 paket punya versi "wanted" yang lebih baru dalam rentang yang sama, misalnya `@tanstack/react-query`, `react`, `react-dom`, `@aws-sdk/*`, `@playwright/test`, `tailwindcss`.
   Versi major yang tersedia tapi tidak diterapkan karena risiko breaking:
   - prisma 8 (saat ini hanya RC)
   - typescript 7
   - eslint 10
   - vitest 5 dan @vitest/coverage-v8 5
   - @types/node 26 (repo target Node 22)
   - lucide-react 1.x, @casl/ability 7, @hookform/resolvers 7, jsdom 31

4. `SECURITY_AUDIT_REPORT.md` yang sudah ada di repo tidak diperbarui oleh audit ini.

## Lingkungan kerja

Node 22.24.0 dipasang di `~/tools` (bukan di repo). Git dipasang dari paket Debian di `~/tools/git-root` karena tidak ada di mesin. Keduanya tidak memengaruhi isi repo.
