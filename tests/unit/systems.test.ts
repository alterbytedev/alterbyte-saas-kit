import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const { SECRET, handled, handle, reportError, transaction } = vi.hoisted(() => ({
  SECRET: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSwMfKQ9r8GKYo=",
  handled: new Set<string>(),
  handle: vi.fn(),
  reportError: vi.fn(),
  transaction: vi.fn(),
}));
vi.mock("@/lib/server/report-error", () => ({ reportError }));
vi.mock("@/lib/server/prisma", () => ({ prisma: { $transaction: transaction } }));
vi.mock("@/config/webhooks", async () => {
  const { defineEvent, readOwnMessage } = await import("@/lib/server/webhook-kind");
  const events = { "order.paid": defineEvent({ data: z.object({ order: z.string() }), handle }) };
  return { webhooks: { automation: { read: readOwnMessage(SECRET), events } } };
});

import { readOwnSystem } from "@/config/systems";
import { callSystem } from "@/lib/server/call-system";
import { RuleError } from "@/lib/server/rules";
import { receiveMessage } from "@/lib/server/services/webhook.service";
import { readSignedId, signBody } from "@/lib/server/signature";

beforeEach(() => {
  vi.resetAllMocks();
  vi.useRealTimers();
  handled.clear();
  // Undone when the work in it fails, as the database does.
  transaction.mockImplementation(async (run) => {
    const before = [...handled];
    const createMany = async ({ data: [{ sender, id }] }: { data: { sender: string; id: string }[] }) => {
      const isNew = !handled.has(`${sender}:${id}`);
      handled.add(`${sender}:${id}`);
      return { count: isNew ? 1 : 0 };
    };
    try {
      return await run({ webhookMessage: { createMany, deleteMany: vi.fn() } });
    } catch (error) {
      handled.clear();
      before.forEach((key) => handled.add(key));
      throw error;
    }
  });
});

describe("the signature", () => {
  it("is the one of Standard Webhooks, as in services/automation/test_automation.py", () => {
    vi.useFakeTimers({ now: 1614265330_000 });
    const headers = signBody("whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", '{"test": 2432232314}', "msg_p5jXN8AQM9LWM0D4loKWxJek");
    expect(headers["webhook-signature"]).toBe("v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=");
  });

  it("refuses another text, id, time or secret, and old messages", () => {
    const headers = signBody(SECRET, "body", "1");
    const read = (changes: Record<string, string> = {}, body = "body", secret = SECRET) => readSignedId(secret, new Headers({ ...headers, ...changes }), body);
    expect(read()).toBe("1");
    expect(read({}, "body ")).toBeNull();
    expect(read({ "webhook-id": "2" })).toBeNull();
    expect(read({ "webhook-timestamp": String(Number(headers["webhook-timestamp"]) + 1) })).toBeNull();
    for (const wrong of ["", "soon"]) expect(read({ "webhook-timestamp": wrong })).toBeNull();
    for (const wrong of ["", "v1,", "v1,x"]) expect(read({ "webhook-signature": wrong })).toBeNull();
    const other = `whsec_${"A".repeat(43)}=`;
    expect(read({}, "body", other)).toBeNull();
    // While one is replaced, both are right.
    expect(read({}, "body", `${other} ${SECRET}`)).toBe("1");
    vi.useFakeTimers({ now: Date.now() + 301_000 });
    expect(read()).toBeNull();
  });
});

describe("the settings", () => {
  const read = (url?: string, secret?: string) => readOwnSystem("Automation", "AUTOMATION", url, secret);

  it("stops at the start when they are half or unsafe", () => {
    expect(read()).toBeNull();
    expect(read("https://a.com/", SECRET)).toEqual({ name: "Automation", url: "https://a.com", secret: SECRET });
    expect(read("http://automation:8000", SECRET)?.url).toBe("http://automation:8000");
    expect(() => read("https://a.com")).toThrow("AUTOMATION_SECRET");
    expect(() => read("http://a.com", SECRET)).toThrow("https");
    expect(() => read("https://a.com", "short")).toThrow("Make one");
  });
});

describe("callSystem", () => {
  const system = { name: "Automation", url: "https://a.com", secret: SECRET };
  const answer = z.object({ ok: z.boolean() });
  const fetch = vi.fn();
  const answers = (...given: (number | Error)[]) =>
    given.forEach((one) => (one instanceof Error ? fetch.mockRejectedValueOnce(one) : fetch.mockResolvedValueOnce(new Response(one === 200 ? '{"ok":true,"more":1}' : "secret detail", { status: one }))));
  const call = (options = {}) => callSystem(system, "/work?name=Ana", { answer, body: { a: 1 }, ...options });

  beforeEach(() => {
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(Math, "random").mockReturnValue(-0.5); // No waiting.
  });

  it("signs what it sends, and reads only what was asked for", async () => {
    answers(200);
    expect(await call()).toEqual({ ok: true });
    const [url, { body, headers, redirect }] = fetch.mock.calls[0];
    expect([url, body, redirect]).toEqual(["https://a.com/work?name=Ana", '{"a":1}', "error"]);
    expect(readSignedId(SECRET, new Headers(headers), body)).toBeTruthy();
  });

  it("tries again with the same key", async () => {
    answers(new Error("lost"), 503, 200);
    expect(await call({ key: "invoice-1" })).toEqual({ ok: true });
    expect(fetch.mock.calls.map(([, { headers }]) => headers["webhook-id"])).toEqual(["invoice-1", "invoice-1", "invoice-1"]);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("does not do something twice without a key, but may read twice", async () => {
    answers(503);
    await expect(call()).rejects.toThrow(RuleError);
    expect(fetch).toHaveBeenCalledTimes(1);
    answers(503, 200);
    expect(await call({ body: undefined })).toEqual({ ok: true });
  });

  it("tells people that it does not answer, and the log why, without personal data", async () => {
    answers(503, 503, 503);
    await expect(call({ key: "1" })).rejects.toThrow("Automation does not answer now. Try again later.");
    expect(reportError.mock.calls[0][0].message).toBe("POST /work of Automation failed with 503");
  });

  it("a refusal or another answer is a mistake to fix", async () => {
    answers(422);
    await expect(call({ key: "1" })).rejects.toThrow("refused with 422");
    expect(fetch).toHaveBeenCalledTimes(1);
    fetch.mockResolvedValueOnce(new Response('{"ok":"yes"}'));
    const error = await call().catch((thrown: unknown) => thrown);
    expect(error).not.toBeInstanceOf(RuleError);
    expect(String(error)).toContain("another answer than expected: ok");
  });

  it("sends the key of a system of others", async () => {
    answers(200);
    await callSystem({ name: "Mail", url: "https://m.com", headers: { Authorization: "Bearer x" } }, "/me", { answer });
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: "GET", headers: { Authorization: "Bearer x" }, body: undefined });
  });
});

describe("messages of another system", () => {
  const send = (type: string, data: unknown, id = "1", sender = "automation", secret = SECRET) => {
    const body = JSON.stringify({ type, data });
    return receiveMessage(sender, new Headers(signBody(secret, body, id)), body);
  };

  it("are handled once", async () => {
    const after = vi.fn().mockResolvedValue(undefined);
    handle.mockResolvedValue(after);
    expect(await send("order.paid", { order: "7", more: 1 })).toBe("done");
    expect(await send("order.paid", { order: "7", more: 1 })).toBe("again");
    expect(await send("order.paid", { order: "8" }, "2")).toBe("done");
    expect(handle.mock.calls.map(([data]) => data)).toEqual([{ order: "7" }, { order: "8" }]);
    expect(after).toHaveBeenCalledTimes(2);
  });

  it("are handled again when it failed, but not when only the news about it failed", async () => {
    handle.mockRejectedValueOnce(new Error("database is down"));
    await expect(send("order.paid", { order: "7" })).rejects.toThrow("database is down");
    handle.mockResolvedValue(() => Promise.reject(new Error("no email")));
    expect(await send("order.paid", { order: "7" })).toBe("done");
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it("need the right sender, a known type and complete data", async () => {
    expect(await send("order.paid", { order: "7" }, "1", "automation", `whsec_${"A".repeat(43)}=`)).toBe("unknown");
    expect(await send("order.paid", { order: "7" }, "1", "toString")).toBe("unknown");
    expect(await send("order.seen", {})).toBe("ignored");
    expect(await send("toString", {})).toBe("ignored");
    expect(await send("order.paid", { order: 7 })).toBe("invalid");
    expect(handle).not.toHaveBeenCalled();
    expect(handled.size).toBe(0);
  });
});
