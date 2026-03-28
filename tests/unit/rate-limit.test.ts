import { describe, it, expect, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import {
  getClientIdentifierFromRequest,
  checkRateLimit,
  RATE_LIMITS,
} from "@/lib/server/rate-limit";

function uniqueId(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

describe("getClientIdentifierFromRequest", () => {
  it("uses first IP from x-forwarded-for", () => {
    const req = new NextRequest("http://localhost/api", {
      headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
    });
    expect(getClientIdentifierFromRequest(req)).toBe("203.0.113.1");
  });

  it("falls back to x-real-ip when forwarded-for missing", () => {
    const req = new NextRequest("http://localhost/api", {
      headers: { "x-real-ip": "198.51.100.2" },
    });
    expect(getClientIdentifierFromRequest(req)).toBe("198.51.100.2");
  });

  it("returns unknown when no IP headers", () => {
    const req = new NextRequest("http://localhost/api");
    expect(getClientIdentifierFromRequest(req)).toBe("unknown");
  });
});

describe("checkRateLimit", () => {
  it("allows requests up to maxAttempts for a fresh key", () => {
    const id = uniqueId("rl-ok");
    const { maxAttempts } = RATE_LIMITS.login;
    for (let i = 0; i < maxAttempts; i += 1) {
      expect(checkRateLimit("login", id).allowed).toBe(true);
    }
  });

  it("blocks after exceeding maxAttempts", () => {
    const id = uniqueId("rl-block");
    const { maxAttempts } = RATE_LIMITS.login;
    for (let i = 0; i < maxAttempts; i += 1) {
      checkRateLimit("login", id);
    }
    expect(checkRateLimit("login", id).allowed).toBe(false);
  });

  it("resets window after windowMs (mocked time)", () => {
    const id = uniqueId("rl-reset");
    const { maxAttempts, windowMs } = RATE_LIMITS.signup;
    let now = 1_000_000;
    const spy = vi.spyOn(Date, "now").mockImplementation(() => now);

    for (let i = 0; i < maxAttempts; i += 1) {
      expect(checkRateLimit("signup", id).allowed).toBe(true);
    }
    expect(checkRateLimit("signup", id).allowed).toBe(false);

    now += windowMs + 1;
    expect(checkRateLimit("signup", id).allowed).toBe(true);

    spy.mockRestore();
  });
});
