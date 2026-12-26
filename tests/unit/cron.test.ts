import { afterEach, describe, expect, it, vi } from "vitest";
import { Cron } from "croner";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/rate-limit", () => ({ deleteExpiredRateLimits: vi.fn(async () => 0) }));
vi.mock("@/lib/server/services/error.service", () => ({ recordError: vi.fn() }));

import { cronJobs } from "@/config/cron";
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
