import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Cron } from "croner";

const { env } = vi.hoisted(() => ({ env: { CRON_SECRET: "" } }));

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ env }));
vi.mock("@/lib/server/rate-limit", () => ({ deleteExpiredRateLimits: vi.fn(async () => 0) }));
vi.mock("@/lib/server/services/error.service", () => ({ recordError: vi.fn() }));

import { cronJobs } from "@/config/cron";
import { GET } from "@/app/api/cron/[job]/route";
import { deleteExpiredRateLimits } from "@/lib/server/rate-limit";
import { startCron } from "@/lib/server/cron";

const state = globalThis as typeof globalThis & { __cronStarted?: boolean };
const stopped: Cron[] = [];

afterEach(() => {
  for (const job of stopped.splice(0)) job.stop();
  delete state.__cronStarted;
});

describe("timed jobs", () => {
  it("have unique names and patterns that the scheduler understands", () => {
    const names = cronJobs.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const { pattern } of cronJobs) {
      expect(() => new Cron(pattern, { paused: true }, () => undefined)).not.toThrow();
    }
  });

  it("start once per process, however often they are asked", () => {
    const job = { name: "once", pattern: "0 0 1 1 *", run: async () => undefined };
    const first = startCron([job]);
    stopped.push(...first);
    expect(first).toHaveLength(1);
    expect(startCron([job])).toEqual([]);
  });
});

describe("jobs that the host starts", () => {
  const ask = (job: string, secret?: string) =>
    GET(new NextRequest(`http://localhost/api/cron/${job}`, { headers: secret ? { authorization: `Bearer ${secret}` } : {} }), {
      params: Promise.resolve({ job }),
    });

  it("need the secret, and nobody gets in when there is none", async () => {
    env.CRON_SECRET = "";
    expect((await ask("cleanup-rate-limits")).status).toBe(401);
    expect((await ask("cleanup-rate-limits", "undefined")).status).toBe(401);
    env.CRON_SECRET = "right";
    expect((await ask("cleanup-rate-limits", "wrong")).status).toBe(401);
    expect(deleteExpiredRateLimits).not.toHaveBeenCalled();
    expect((await ask("cleanup-rate-limits", "right")).status).toBe(200);
    expect(deleteExpiredRateLimits).toHaveBeenCalledOnce();
    expect((await ask("nothing", "right")).status).toBe(404);
  });

  it("are all in vercel.json", () => {
    const { crons } = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string }[] };
    expect(crons.map(({ path }) => path).sort()).toEqual(cronJobs.map(({ name }) => `/api/cron/${name}`).sort());
  });
});
