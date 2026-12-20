import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

const { recordError, checkRateLimit } = vi.hoisted(() => ({ recordError: vi.fn(), checkRateLimit: vi.fn() }));
vi.mock("@/lib/server/services/error.service", () => ({ recordError }));
vi.mock("@/lib/server/rate-limit", () => ({ checkRateLimit, checkApiRateLimit: vi.fn(), getClientIdentifier: () => "ip" }));
vi.mock("@/lib/server/auth", () => ({ getAuthUser: async () => null }));
vi.mock("@/lib/rbac/role-cache", () => ({}));

import { POST } from "@/app/api/errors/route";

const valid = { code: "0a1b2c3d", name: "TypeError", message: "x", stack: "", path: "/", breadcrumbs: [] };
const send = (body: string) => POST(new NextRequest("http://localhost/api/errors", { method: "POST", body }));

beforeEach(() => {
  recordError.mockReset();
  checkRateLimit.mockReset().mockResolvedValue({ allowed: true });
});

it("saves an error from the browser, also of someone who is signed out", async () => {
  expect((await send(JSON.stringify(valid))).status).toBe(204);
  expect(recordError.mock.calls[0][1]).toMatchObject({ source: "browser", code: "0a1b2c3d", user: null });
});

it("refuses what is too much, too large or wrong", async () => {
  expect((await send("{"))?.status).toBe(400);
  expect((await send(JSON.stringify({ ...valid, code: "<script>" }))).status).toBe(400);
  expect((await send(JSON.stringify({ ...valid, extra: "x".repeat(40_000) }))).status).toBe(413);
  checkRateLimit.mockResolvedValue({ allowed: false });
  expect((await send(JSON.stringify(valid))).status).toBe(429);
  expect(recordError).not.toHaveBeenCalled();
});
