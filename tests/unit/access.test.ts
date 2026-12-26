import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * What nobody may forget: every action and route asks who it is, and every query
 * stays inside the tenant. The rules are in docs/ai/backend.md. Never add an exception
 * to get past one: fix the code, or ask.
 */
const read = (pattern: string) =>
  globSync(pattern)
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => !path.startsWith("src/generated/"))
    .map((path) => ({ path, source: readFileSync(path, "utf8") }));

const code = read("src/**/*.{ts,tsx}");

/** From `start`, just after a bracket opens, to the one that closes it. */
function untilClosed(source: string, start: number) {
  let depth = 1;
  let end = start;
  while (depth > 0 && end < source.length) depth += { "(": 1, "{": 1, "[": 1, ")": -1, "}": -1, "]": -1 }[source[end++]] ?? 0;
  return source.slice(start, end);
}

describe("server actions", () => {
  /** For people who are not signed in yet. */
  // Anyone may send an answer to the public survey; the tenant and a rate limit protect it.
  const open = ["src/lib/server/auth-actions.ts", "src/app/survey/[tenant]/actions.ts", "src/lib/i18n/actions.ts"];
  const files = code.filter(({ path, source }) => /^["']use server["']/m.test(source) && !open.includes(path));
  const guard = /\b(withActionPermission|require\w+)\(/;
  const actions = files.flatMap(({ path, source }) => {
    const parts = source
      .split(/^(?=(?:export )?(?:async function|function|const) )/m)
      .slice(1)
      .map((body) => ({ body, name: /(?:function|const) (\w+)/.exec(body)![1] }));
    // A helper of this file that asks is as good, such as `changePeople` for several actions.
    const helpers = parts.filter(({ body }) => !body.startsWith("export ") && guard.test(body)).map(({ name }) => name);
    const isGuarded = (body: string) => guard.test(body) || helpers.some((name) => new RegExp(`\\b${name}\\(`).test(body));
    return parts.filter(({ body }) => body.startsWith("export ")).map(({ name, body }) => ({ name: `${path} ${name}`, isGuarded: isGuarded(body) }));
  });

  it("are found", () => expect(actions.length).toBeGreaterThan(5));

  it("all check who asks", () => {
    const unguarded = actions.filter(({ isGuarded }) => !isGuarded);
    expect(unguarded.map(({ name }) => name), 'Start with withActionPermission(["invoice:edit"], async (user) => ...)').toEqual([]);
  });
});

describe("API routes", () => {
  /** Everyone may call these. A signature, a token or a limit protects them instead. */
  const open = [
    "src/app/api/auth/[...all]/route.ts",
    "src/app/api/errors/route.ts",
    "src/app/api/health/route.ts",
    "src/app/api/openapi.json/route.ts",
    "src/app/api/analytics/vitals/route.ts",
    // The secret of the scheduler lets it in.
    "src/app/api/cron/[job]/route.ts",
    "src/app/api/sso/logout/route.ts",
    "src/app/api/tasks/[id]/callback/route.ts",
    "src/app/api/webhooks/[sender]/route.ts",
    "src/app/api/payments/stripe/route.ts",
    "src/app/api/payments/xendit/route.ts",
    "src/app/sso/route.ts",
  ];

  it("all check who asks", () => {
    const unguarded = code
      .filter(({ path }) => path.endsWith("/route.ts") && !open.includes(path))
      .flatMap(({ path, source }) =>
        [...source.matchAll(/export (?:async function|const) (GET|POST|PUT|PATCH|DELETE)\b([\s\S]{0,80})/g)]
          .filter(([, , start]) => !/^ = with(AuthUser|Permission)\w*\(/.test(start))
          .map(([, method]) => `${method} ${path}`)
      );
    expect(unguarded, 'Write export const GET = withPermissionAndRateLimit(["invoice:read"], async (request, user) => ...)').toEqual([]);
  });
});

describe("rows of a tenant", () => {
  /** Tables of the kit itself. Their services have tests of their own, and some rows belong to a person. */
  const ownTests = ["TenantMember", "TenantInvite", "ActivityLog", "Notification", "BackgroundTask"];
  const schema = readFileSync("prisma/schema.prisma", "utf8");
  const models = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)].map(([, name, body]) => ({ name, body }));
  const tables = models.filter(({ name, body }) => /^\s+tenantId\s/m.test(body) && !ownTests.includes(name)).map(({ name }) => name);
  /** Of the platform or of a person. Everything else belongs to a tenant. */
  const withoutTenant = ["User", "Session", "Account", "Verification", "RoleAccess", "SiteConfig", "RateLimit", "WebhookMessage", "ErrorIssue", "ErrorEvent", "Tenant"];

  it("every table says whose rows it has", () => {
    const missing = models.filter(({ name, body }) => !/^\s+(tenantId|userId)\s/m.test(body) && !withoutTenant.includes(name));
    expect(missing.map(({ name }) => name), "Add tenantId, see docs/ai/backend.md. A part of another row, such as a line of an invoice, gets it too").toEqual([]);
  });

  it("every query names the tenant", () => {
    const loose = tables.flatMap((table) => {
      const call = new RegExp(`\\.${table.charAt(0).toLowerCase()}${table.slice(1)}\\.(\\w+)\\(`, "g");
      return code.flatMap(({ path, source }) =>
        [...source.matchAll(call)].flatMap(({ 0: text, 1: method, index }) => {
          const query = untilClosed(source, index + text.length);
          // `where` made above the query, in the same function.
          const above = source.slice(source.lastIndexOf("\nexport ", index), index);
          const isNamed = /\btenantId\b/.test(query) || (/\bwhere\b(?!:)/.test(query) && /\bwhere\b[^=;]*= \{[^;]*?\btenantId\b/.test(above));
          return isNamed ? [] : [`${path}:${source.slice(0, index).split("\n").length} ${table}.${method}`];
        })
      );
    });
    expect(loose, "Put tenantId in the where, or in the data of create. An id alone reaches the rows of others").toEqual([]);
  });
});
