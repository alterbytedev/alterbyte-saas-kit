// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";

const fetchMock = vi.fn(async () => new Response());
let report: typeof import("@/lib/browser-errors").reportBrowserError;

beforeEach(async () => {
  vi.resetModules();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  ({ reportBrowserError: report } = await import("@/lib/browser-errors"));
});

it("sends an error once and gives it a code", () => {
  const error = new Error("boom");
  const code = report(error);
  expect(code).toMatch(/^[0-9a-f]{8}$/);
  expect(report(error)).toBe(code);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("does not send errors of the server, redirects, lost connections or browser extensions", () => {
  expect(report(Object.assign(new Error("x"), { digest: "123" }))).toBe("123");
  expect(report(Object.assign(new Error("x"), { digest: "NEXT_REDIRECT;/login" }))).toBeUndefined();
  expect(report(Object.assign(new Error("x"), { stack: "at chrome-extension://abc/a.js:1:1" }))).toBeUndefined();
  expect(report(new TypeError("Failed to fetch"))).toBeUndefined();
  expect(fetchMock).not.toHaveBeenCalled();
});

it("stops after ten, so a loop cannot flood the server", () => {
  for (let i = 0; i < 30; i += 1) report(new Error(`loop ${i}`));
  expect(fetchMock).toHaveBeenCalledTimes(10);
});
