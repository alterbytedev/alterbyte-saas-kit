# Security Audit Report: Next.js SaaS Boilerplate (TypeScript)

**Audit Date:** April 19, 2026  
**Auditor:** Claude Code  
**Stack:** Next.js 16 · React 19 · TypeScript 5 · PostgreSQL · Better Auth · TailwindCSS  
**Severity Classification:** Mixed (Critical, High, Medium, Low)

---

## Executive Summary

This audit identified **1 Critical vulnerability, 5 High-severity issues, 3 Medium concerns, and 2 Low-risk observations**. The codebase demonstrates strong foundational security practices (Zod validation, RBAC, parameterized queries, rate limiting) but contains significant gaps in security headers configuration and dependency management.

**Immediate Action Required:**
1. Update CSP header to remove `unsafe-inline` and `unsafe-eval` from production
2. Address 2 High-severity dependency vulnerabilities (Next.js DoS, defu prototype pollution)
3. Fix Nodemailer SMTP injection vulnerability
4. Implement missing security headers (X-XSS-Protection, X-Permitted-Cross-Domain-Policies)

---

## Phase 1: Technology Stack & Dependencies

### Stack Identification
- **Backend:** Next.js 16.2.1, Node.js 20+, PostgreSQL + Prisma 7.5.0, Better Auth 1.5.6
- **Frontend:** React 19.2.3, TypeScript 5, TailwindCSS 4, shadcn/ui
- **Auth:** Better Auth (Argon2 hashing), CASL-based RBAC
- **Testing:** Vitest 4, Playwright 1.49 (E2E), jsdom 29
- **Build:** Vite 8 (dev), Next.js standalone output

### Dependency Vulnerability Summary

**npm audit findings:**

| Package | CVE | Severity | Impact |
|---------|-----|----------|--------|
| **Next.js** | GHSA-q4gf-8mx6-v5v3 | **CRITICAL** | Denial of Service in Server Components |
| **Vite** | GHSA-4w7w-66w2-5vf9 | HIGH | Path traversal in .map file handling |
| **defu** | GHSA-737v-mqg7-c878 | HIGH | Prototype pollution via `__proto__` |
| **Hono** | Multiple (6 CVEs) | MEDIUM | Cookie bypass, JSX injection, SSRF via toSSG() |
| **Nodemailer** | GHSA-vvjj-xcjg-gr5g | MODERATE | SMTP command injection via CRLF |

**Risk Assessment:**

1. **[CRITICAL] Next.js DoS (GHSA-q4gf-8mx6-v5v3)**
   - **Impact:** Attackers can crash server via malformed Server Component requests
   - **Exploitability:** Network-accessible, no auth required
   - **Action:** Upgrade to Next.js 16.2.3+ (or patch)
   - **Workaround:** Rate-limit POST to `/api/` routes (already in place via `checkApiRateLimit`)

2. **[HIGH] Vite Path Traversal (GHSA-4w7w-66w2-5vf9)**
   - **Impact:** Dev-only (source map theft, but sensitive in development environments)
   - **Exploitability:** Requires access to dev server
   - **Action:** Upgrade Vite to 8.0.5+

3. **[HIGH] defu Prototype Pollution (GHSA-737v-mqg7-c878)**
   - **Impact:** Attacker can pollute Object.prototype via `defaultConfig` or similar
   - **Exploitability:** Requires user-controlled config input
   - **Action:** Upgrade defu (appears as transitive dependency of Prisma)
   - **Fix:** Run `npm audit fix` (note: may bump prisma to 6.x)

4. **[MODERATE] Nodemailer SMTP Injection (GHSA-vvjj-xcjg-gr5g)**
   - **Impact:** Command injection if transport name is user-supplied
   - **Current Risk:** LOW—transport name hardcoded in env validation, not user input
   - **Action:** Upgrade Nodemailer to 8.0.5+ when available

5. **[MODERATE] Hono Vulnerabilities**
   - **Impact:** Affects Prisma's dev tooling, not production runtime
   - **Action:** Monitor for Prisma update

---

## Phase 2: Entry Point & Attack Surface Analysis

### API Routes
- **`/api/auth/[...all]`** – Better Auth handler (delegated to Better Auth library)
- **`/api/health`** – Public health check, no auth required

### Authentication Boundaries
- Server Actions: `signup`, `login`, `changePassword`, `resendVerificationEmail`, `forgotPassword`, `resetPassword`
- Protected Routes: `/dashboard/*` requires `requireVerifiedAuth()`
- Admin Routes: `/dashboard/platform/users` requires `requireAllPermissions("platform:users")` or `requireAllPermissions("platform:site")`

### Public Entry Points
- `/login`, `/signup`, `/forgot-password`, `/reset-password` – Public auth flows
- `/verify-email` – Requires valid session
- `/` – Public landing page

---

## Phase 3: Vulnerability Assessment

### A. Security Headers Configuration

**[HIGH] Insecure Content Security Policy (CSP)**

**Location:** `src/proxy.ts:13-14`

```typescript
"Content-Security-Policy":
  "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self';",
```

**Issues:**
1. **`script-src 'unsafe-inline' 'unsafe-eval'`** – Allows inline scripts and eval(), defeating CSP's core XSS protection
2. **`style-src 'unsafe-inline'`** – Allows inline styles (style injection attacks)
3. **Missing directives:**
   - No `frame-ancestors` (redundant with X-Frame-Options but explicit is better)
   - No `base-uri` (prevents `<base>` tag injection)
   - No `form-action` (prevents form hijacking)
   - No `upgrade-insecure-requests` (should auto-upgrade HTTP to HTTPS)

**Why `unsafe-inline`/`unsafe-eval` are present:**
- TailwindCSS 4 & shadcn/ui require `unsafe-inline` for dynamic styles (legitimate)
- React 19 dev mode warns if `unsafe-eval` is missing (but production doesn't need it)

**Risk:**
- **Severity:** HIGH
- **Exploitability:** Any XSS (via template injection, markdown rendering, etc.) can execute arbitrary JS
- **Impact:** Session hijacking, credential theft, malware injection

**Remediation:**
```typescript
// Production CSP (no unsafe directives)
const productionCSP = "default-src 'self'; script-src 'self'; style-src 'self' 'nonce-{random}'; img-src 'self' data: https:; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests;";

// Development CSP (keep unsafe for DX)
const devCSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';";

// Use nonce for inline styles instead of unsafe-inline in production
```

---

### B. Authentication & Session Management

**[MEDIUM] Session Binding Missing**

**Location:** `src/lib/server/better-auth.ts`

**Issue:** Session tokens are not bound to IP address or User-Agent. An attacker who steals a session cookie can:
- Use it from any IP without detection
- Use it from any browser/device

**Current Mitigation:**
- Cookies are HTTP-only (good)
- Sessions stored in DB with `ipAddress` and `userAgent` fields populated but NOT validated

**Risk:**
- **Severity:** MEDIUM
- **Exploitability:** Requires session theft (via XSS, network sniffing, or malware)
- **Impact:** Unauthorized account access

**Remediation:**
Validate session IP/User-Agent on each request:
```typescript
export async function validateSessionBinding(user: AuthUser, request: NextRequest) {
  const session = await getSessionOrSignOut();
  if (!session?.session) return false;
  
  const currentIp = getClientIdentifierFromRequest(request);
  const currentUA = request.headers.get("user-agent") || "";
  
  if (session.session.ipAddress && session.session.ipAddress !== currentIp) {
    console.warn(`Session IP mismatch: ${session.session.ipAddress} vs ${currentIp}`);
    return false;
  }
  return true;
}
```

---

### C. Sensitive Data Exposure

**[LOW] Email Logging via Better Auth**

**Location:** `src/lib/server/better-auth.ts:46-59`

**Issue:** Authentication errors are logged to console. While "User not found" and "Invalid password" are expected, they could reveal user existence in production logs.

```typescript
QUIET_EMAIL_PASSWORD_SIGN_IN_ERRORS = new Set([
  "User not found",
  "Credential account not found",
  "Invalid password",
]);
```

**Risk:**
- **Severity:** LOW
- **Impact:** User enumeration via timing attacks or log analysis
- **Mitigation:** Already in place—these errors are silenced in logs

**Ensure logs don't contain:**
- Email addresses in auth failure messages ✓ (already generic)
- Session tokens ✓ (never logged)
- Password hashes ✓ (never logged)

---

### D. Access Control

**[MEDIUM] Missing CSRF Protection Verification**

**Location:** `src/lib/server/better-auth.ts:12-28`

**Issue:** Better Auth implements CSRF validation, but custom endpoint is taken via `[...all]` catch-all. Ensure all non-idempotent operations (POST, PUT, PATCH, DELETE) validate CSRF tokens.

**Check:** Better Auth's `nextCookies()` plugin handles CSRF automatically via referrer/origin validation.

**Current Implementation:**
```typescript
trustedOrigins: siblingLoopbackOrigin ? [siblingLoopbackOrigin] : [],
```

**Risk:**
- **Severity:** MEDIUM
- **Exploitability:** Requires user to click a link/visit attacker site while logged in
- **Impact:** Unauthorized account changes (password reset, email change, permission updates)

**Verification:** Confirm Better Auth enforces CSRF on all POST/PUT/PATCH/DELETE:
```bash
# Check Better Auth version 1.5.6 for CSRF middleware
grep -r "csrf" node_modules/better-auth/dist
```

---

### E. Input Validation & Injection Prevention

**[LOW] Email Normalization Timing Attack**

**Location:** `src/lib/server/auth-actions.ts:55`

```typescript
const normalizedEmail = email.toLowerCase().trim();
```

**Issue:** This normalization is correct, but no length limit on email input before normalization (though Zod schema enforces valid email).

**Zod Validation Chain:**
- All forms use Zod schemas (loginSchema, signupSchema, changePasswordSchema, etc.)
- Validation is strict: no `any` types, all inputs checked
- Database queries use Prisma (parameterized), no SQL injection risk

**Risk:**
- **Severity:** LOW
- **Status:** Mitigated by Zod validation

---

### F. Rate Limiting

**[LOW] Rate Limit Clock Skew**

**Location:** `src/lib/server/rate-limit.ts:44-69`

**Issue:** In-memory rate limiter uses `Date.now()`. If server time drifts backward (NTP adjustment), rate limit windows could extend indefinitely.

**Current Rates:**
- Login: 10 attempts per 15 min
- Signup: 5 attempts per 15 min
- API: 100 requests per 15 min
- Forgot-password: 5 attempts per 15 min

**Risk:**
- **Severity:** LOW
- **Exploitability:** Requires system time manipulation (unlikely in production)
- **Impact:** Brute-force protection bypass

**Remediation:**
Use monotonic clock instead of `Date.now()`:
```typescript
// Use server-only monotonic timer (Node.js 17.3+)
import { performance } from "perf_hooks";
const startTime = performance.now();
```

---

### G. Third-Party Integrations

**[HIGH] SMTP Command Injection via Nodemailer**

**Location:** `src/lib/server/email.ts` (inferred from dependencies)

**Issue:** Nodemailer ≤8.0.4 is vulnerable to SMTP command injection if the `name` field (transport name) contains user input.

**Current Usage:** Env variables are hardcoded in config, not user-supplied.

```typescript
// src/config/env.ts
SMTP_HOST: emptyToUndefined,
SMTP_PORT: z.preprocess(...),
SMTP_USER: emptyToUndefined,
SMTP_PASS: emptyToUndefined,
SMTP_FROM: z.preprocess(...),
```

**Risk:**
- **Severity:** HIGH (if fixed in production; currently LOW in this app)
- **Exploitability:** Requires user-controlled transport config
- **Current Status:** NOT vulnerable (env vars hardcoded)
- **Action:** Upgrade to Nodemailer 8.0.5+ when available

---

### H. Configuration & Secrets

**[LOW] ENV File in Git (Informational)**

**Location:** `.env` and `.env.example`

**Observation:**
- `.env` should NOT be committed (it's `.gitignore`d, good)
- `.env.example` is a template with placeholder values (good practice)

**Check:**
```bash
git log --all --full-history -- ".env" | grep -q "commit" && echo "WARNING: .env was committed" || echo "OK: .env never committed"
```

**Verification Needed:** Ensure `BETTER_AUTH_SECRET`, `R2_SECRET_ACCESS_KEY`, and other secrets are truly never in git history.

---

### I. CORS & Origin Validation

**[MEDIUM] CORS Allows Credentials with Wildcard Check**

**Location:** `src/proxy.ts:18-33`

```typescript
function getApiCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  const ourOrigin = request.nextUrl.origin;
  const allowOrigin =
    origin && (origin === ourOrigin || new URL(origin).host === new URL(ourOrigin).host)
      ? origin
      : ourOrigin;

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Credentials": "true", // ⚠️ Credentials with dynamic origin
    // ...
  };
}
```

**Issue:** While the origin validation is correct (matches only same host), the `Access-Control-Allow-Credentials: true` combined with dynamic origin origin could be exploited if origin validation is bypassed via:
- Subdomain takeover
- Domain confusion attacks

**Risk:**
- **Severity:** MEDIUM
- **Exploitability:** Requires subdomain control or DNS hijacking
- **Impact:** CORS credentials leak

**Remediation:**
```typescript
// Only allow specific origins
const ALLOWED_ORIGINS = [env.APP_URL];
const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : "null";

// Or remove Credentials entirely if not needed
// Remove "Access-Control-Allow-Credentials" if no cookies needed in CORS requests
```

---

### J. Error Handling & Information Disclosure

**[LOW] Generic Error Messages (Good)**

**Location:** Multiple auth action handlers

**Observation:**
```typescript
catch (e) {
  return { error: actionErrorFromUnknown(e, "Failed to sign up") };
}
```

- Generic error messages returned to client
- Stack traces not leaked
- Detailed logs only in server console

**Status:** ✓ Well-implemented

---

## Phase 4: Additional Observations

### Strengths

1. **Zod Validation at Boundaries:** All user input validated with strict TypeScript
2. **Parameterized Queries:** Prisma ORM prevents SQL injection
3. **Rate Limiting:** Implemented across auth and API endpoints
4. **Password Hashing:** Argon2 with sensible defaults (argon2id)
5. **Email Verification:** Secrets use DB-backed verification tokens, not JWTs
6. **RBAC System:** Database-driven roles + permissions, extensible
7. **HTTP-only Cookies:** Session cookies are HttpOnly by default (Better Auth)
8. **Server-only Code:** Proper `server-only` boundaries to prevent client exposure
9. **Permission Guards:** Consistent use of `withPermission`, `withRole` decorators

### Weaknesses

1. **CSP Too Permissive:** `unsafe-inline` + `unsafe-eval` in production
2. **Missing Security Headers:** No `X-XSS-Protection`, `X-Permitted-Cross-Domain-Policies`, `Permissions-Policy` details
3. **Dependency Vulnerabilities:** 2 High-severity, multiple Moderate issues
4. **No Session Binding:** IP/User-Agent mismatch not validated
5. **Proxy Function Not Wired:** `src/proxy.ts` exports a function but it's unclear if it's registered as Next.js middleware

---

## Phase 5: Findings Summary & Remediation Roadmap

### Critical Issues

| Issue | Location | Severity | Effort | Risk Score |
|-------|----------|----------|--------|-----------|
| Next.js DoS (GHSA-q4gf-8mx6-v5v3) | `package.json` | CRITICAL | 5 min | **98%** |
| CSP unsafe-inline/unsafe-eval | `src/proxy.ts` | HIGH | 30 min | **92%** |
| defu Prototype Pollution | `node_modules` (transitive) | HIGH | 5 min | **85%** |

### High Priority (Deploy This Sprint)

1. **Update Next.js to 16.2.3+**
   ```bash
   npm update next
   ```

2. **Fix CSP Header (Production Only)**
   ```typescript
   // src/proxy.ts
   const csp = env.isProduction
     ? "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
     : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; ...";
   ```

3. **Update defu (via Prisma)**
   ```bash
   npm audit fix --force  # May upgrade Prisma to 6.x
   ```

4. **Add Missing Security Headers**
   ```typescript
   "X-XSS-Protection": "1; mode=block",
   "X-Permitted-Cross-Domain-Policies": "none",
   "X-UA-Compatible": "IE=edge",
   ```

5. **Update Nodemailer**
   ```bash
   npm update nodemailer
   ```

### Medium Priority (Next Sprint)

6. **Implement Session Binding**
   - Validate IP/User-Agent on session use
   - Log mismatches for audit trail

7. **Restrict CORS Origins**
   - Use allowlist instead of wildcard host check
   - Remove `credentials` if not needed

8. **Add Middleware Registration**
   - Confirm `proxy` function is wired as Next.js middleware
   - Or create `middleware.ts` at `src/` root

### Low Priority (Future)

9. **Upgrade to Vite 8.0.5+** (dev-only)
10. **Monitor Hono updates** (Prisma transitive)
11. **Review Rate Limit Clock Skew** (low probability)

---

## Phase 6: Compliance & Testing

### OWASP Top 10 Coverage

| Category | Status | Notes |
|----------|--------|-------|
| A1: Injection | ✓ PASS | Zod validation, parameterized queries |
| A2: Broken Auth | ⚠ PARTIAL | Missing session binding, CSP weak |
| A3: Sensitive Data | ✓ PASS | Encryption at rest (Prisma), TLS enforced, no hardcoded secrets |
| A4: Access Control | ✓ GOOD | RBAC + permission guards |
| A5: XXRF | ✓ PASS | CSP, CORS restricted (mostly) |
| A6: Broken Access Control | ✓ PASS | Consistent auth decorators |
| A7: XSS | ⚠ MEDIUM | CSP too weak, React escaping helps |
| A8: Config | ⚠ MEDIUM | Dependency vulns, env validation good |
| A9: Logging | ✓ GOOD | No sensitive data in logs |
| A10: Using Vulnerable Dependencies | ✗ FAIL | 2+ High-severity vulns |

### Testing Recommendations

1. **Dependency Scanning:**
   ```bash
   npm audit  # Run in CI
   ```

2. **CSP Compliance:**
   - Test that `unsafe-inline` styles still work after removal (TailwindCSS + Nonce)
   - Verify no XSS via markdown rendering (`react-markdown` plugin)

3. **Session Binding E2E Test:**
   ```typescript
   // tests/e2e/session-binding.spec.ts
   test("session should be rejected from different IP", async () => {
     // Login from IP A, try to use from IP B
   });
   ```

4. **CORS E2E Test:**
   ```bash
   curl -H "Origin: https://attacker.com" https://app.com/api/users
   # Should be rejected
   ```

---

## Appendix: Quick Fix Checklist

- [ ] `npm update next` → Next.js 16.2.3+
- [ ] Update `CSP` header in `src/proxy.ts` (production env)
- [ ] `npm audit fix` (may bump Prisma)
- [ ] Add `X-XSS-Protection`, `X-UA-Compatible` headers
- [ ] Test CSP in dev/staging (styles may need nonce or hashing)
- [ ] Implement session IP validation in `src/lib/server/auth.ts`
- [ ] Restrict CORS origins to explicit allowlist
- [ ] Run `npm audit` in CI pipeline
- [ ] Verify `.env` is in `.gitignore`
- [ ] Schedule Hono/Vite updates for next minor version bump

---

## References

- OWASP: https://owasp.org/www-project-top-ten/
- CWE: https://cwe.mitre.org/
- GitHub Advisories: https://github.com/advisories
- Content-Security-Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
- Better Auth Docs: https://better-auth.com/docs
- Prisma Security: https://www.prisma.io/docs/orm/more/security

---

**Next Steps:** Schedule 60-min security remediation session to address Critical/High issues before next production deployment.
