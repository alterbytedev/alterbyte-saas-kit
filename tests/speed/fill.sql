-- A platform that has been in use for years. A page that is fast with ten rows
-- can be slow with this. A new table gets rows here too: a test checks it.

INSERT INTO "User" (id, name, email, email_verified, "createdAt", "updatedAt")
SELECT 'u' || n, 'Person ' || n, 'person' || n || '@example.com', n % 10 > 0, now() - n * interval '1 hour', now()
FROM generate_series(1, 20000) n;

INSERT INTO "Account" (id, "accountId", "providerId", "userId", password, "updatedAt")
SELECT 'a' || n, 'u' || n, 'credential', 'u' || n, 'none', now() FROM generate_series(1, 20000) n;

INSERT INTO "Session" (id, "expiresAt", token, "updatedAt", "userId")
SELECT 's' || n, now() + interval '5 days', 'token' || n, now(), 'u' || (n % 20000 + 1) FROM generate_series(1, 40000) n;

INSERT INTO "Verification" (id, identifier, value, "expiresAt", "updatedAt")
SELECT 'v' || n, 'reset-password:' || n, 'u' || n, now() + interval '1 hour', now() FROM generate_series(1, 2000) n;

INSERT INTO "RateLimit" (key, count, "resetAt") SELECT 'old:' || n, 1, now() + interval '1 hour' FROM generate_series(1, 5000) n;
-- With a provider, so starting a payment is measured.
INSERT INTO "SiteConfig" (id, payment_provider, "updatedAt") VALUES ('site', 'stripe', now());
INSERT INTO "RoleAccess" (permission, role, "updatedAt") VALUES ('tenant:activity', 'operator', now());

-- "t0" is the tenant that is measured. The admin from prisma/seed.ts works in it.
INSERT INTO "Tenant" (id, name, "createdAt", "updatedAt")
SELECT 't' || n, 'Company ' || n, now() - n * interval '1 day', now() FROM generate_series(0, 2000) n;
UPDATE "TenantMember" SET "tenantId" = 't0';
INSERT INTO "TenantMember" (id, "tenantId", "userId", role, "createdAt")
SELECT 'm' || n, CASE WHEN n <= 300 THEN 't0' ELSE 't' || (n % 2000 + 1) END, 'u' || n,
       CASE WHEN n % 20 = 0 THEN 'admin' WHEN n % 3 = 0 THEN 'operator' ELSE 'viewer' END, now() - n * interval '1 minute'
FROM generate_series(1, 15000) n;
INSERT INTO "TenantInvite" (id, "tenantId", email, role, "expiresAt")
SELECT 'i' || n, 't' || (n % 200), 'new' || n || '@example.com', 'viewer', now() + interval '5 days' FROM generate_series(1, 10000) n;

INSERT INTO "ActivityLog" (id, "tenantId", actor, "actorId", action, summary, "createdAt")
SELECT 'l' || n, 't' || (CASE WHEN n % 2 = 0 THEN 0 ELSE n % 2000 END), 'person' || (n % 300 + 1) || '@example.com', 'u' || (n % 300 + 1),
       'member.added', 'added person' || n || '@example.com', now() - n * interval '30 seconds'
FROM generate_series(1, 200000) n;

INSERT INTO "Notification" (id, "userId", "tenantId", title, href, "createdAt")
SELECT 'n' || n, CASE WHEN n % 20 = 0 THEN (SELECT id FROM "User" WHERE "superAdmin" LIMIT 1) ELSE 'u' || (n % 15000 + 1) END,
       CASE WHEN n % 3 = 0 THEN 't' || (n % 2000) END, 'Something happened', '/dashboard?invite=' || n, now() - n * interval '1 minute'
FROM generate_series(1, 100000) n;

INSERT INTO "BackgroundTask" (id, "tenantId", "userId", kind, input, status, done, total, "runId", "aliveUntil", "createdAt", "updatedAt")
SELECT 'b' || n, 't0', 'u' || (n % 300 + 1), 'nothing', '{}', COALESCE((ARRAY['failed', 'running'])[n % 10 + 1], 'succeeded'), 5, 10, 'r' || n, now() + interval '1 day', now() - n * interval '1 minute', now()
FROM generate_series(1, 30000) n;

INSERT INTO "WebhookMessage" (sender, id, "receivedAt")
SELECT 'other', 'w' || n, now() - n * interval '1 minute' FROM generate_series(1, 40000) n;

INSERT INTO "ErrorIssue" (id, fingerprint, source, name, message, location, count, "firstSeenAt", "lastSeenAt")
SELECT 'e' || n, 'f' || n, CASE WHEN n % 2 = 0 THEN 'server' ELSE 'browser' END, 'TypeError', 'Cannot read ' || n, 'src/app/page.tsx:' || n, 50,
       now() - interval '20 days', now() - n * interval '10 minutes'
FROM generate_series(1, 500) n;
INSERT INTO "ErrorEvent" (id, "issueId", code, kind, path, stack, "userId", "createdAt")
SELECT 'ee' || n, 'e' || (n % 500 + 1), lpad(to_hex(n), 8, '0'), 'page', '/dashboard', repeat('at line (src/app/page.tsx:1:1)', 40), 'u' || n, now() - n * interval '1 minute'
FROM generate_series(1, 10000) n;

INSERT INTO "TwoFactor" (id, secret, "backupCodes", "userId")
SELECT 'tf' || n, 'secret' || n, 'codes', 'u' || n FROM generate_series(1, 5000) n;
INSERT INTO "Passkey" (id, "publicKey", "userId", "credentialID", counter, "deviceType", "backedUp", "createdAt")
SELECT 'pk' || n, 'key', 'u' || (n % 5000 + 1), 'credential' || n, 0, 'singleDevice', false, now() FROM generate_series(1, 8000) n;

-- Every fourth row belongs to "t0"; the running subscriptions are its newest.
INSERT INTO "Payment" (id, "tenantId", provider, "planId", mode, status, amount, currency, "externalId", "subscriptionId", "createdAt", "updatedAt")
SELECT 'pay' || n, CASE WHEN n % 4 = 0 THEN 't0' ELSE 't' || (n % 2000 + 1) END, 'stripe', CASE WHEN n <= 400 THEN 'old' ELSE 'starter' END,
       CASE WHEN n <= 400 THEN 'subscription' ELSE 'payment' END,
       CASE WHEN n <= 400 THEN 'active' WHEN n % 3 = 0 THEN 'pending' ELSE 'paid' END, 900, 'USD',
       CASE WHEN n % 4 = 0 THEN 't0' ELSE 't' || (n % 2000 + 1) END || '.' || n, CASE WHEN n <= 400 THEN 'sub' || n END, now() - n * interval '10 minutes', now()
FROM generate_series(1, 40000) n;

-- samples:start
INSERT INTO "SurveyResponse" (id, "tenantId", satisfaction, recommend, favorites, "createdAt")
SELECT 'sr' || n, CASE WHEN n % 10 = 0 THEN 't0' ELSE 't' || (n % 2000 + 1) END, n % 5 + 1, (ARRAY['yes', 'maybe', 'no'])[n % 3 + 1], '{}', now() - n * interval '10 minutes'
FROM generate_series(1, 50000) n;
INSERT INTO "Project" (id, "tenantId", name, status, "ownerId", "createdAt", "updatedAt")
SELECT 'p' || n, 't' || (n % 5), 'Project ' || n, (ARRAY['planned', 'active', 'done'])[n % 3 + 1], 'u' || (n % 300 + 1), now() - n * interval '5 minutes', now()
FROM generate_series(1, 50000) n;
-- samples:end

ANALYZE;
