// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

async function load(settings: Record<string, string>) {
  vi.resetModules();
  const names = ["APP_URL", "BETTER_AUTH_URL", "VERCEL_ENV", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_BRANCH_URL"];
  for (const name of names) vi.stubEnv(name, settings[name] ?? "");
  const { env } = await import("@/config/env");
  return [env.APP_URL, env.BETTER_AUTH_URL];
}

const vercel = { VERCEL_PROJECT_PRODUCTION_URL: "acme.com", VERCEL_BRANCH_URL: "acme-git-x.vercel.app" };
const both = (url: string) => [url, url];

afterEach(() => vi.unstubAllEnvs());

it("never uses localhost as the address of a site on Vercel", async () => {
  const production = { ...vercel, VERCEL_ENV: "production" };
  expect(await load(production)).toEqual(both("https://acme.com"));
  const copied = { APP_URL: "http://localhost:3000", BETTER_AUTH_URL: "http://localhost:3000" };
  expect(await load({ ...production, ...copied })).toEqual(both("https://acme.com"));
  expect(await load({ ...vercel, VERCEL_ENV: "preview" })).toEqual(both("https://acme-git-x.vercel.app"));
});

it("keeps the address that is set, and localhost on a computer", async () => {
  const set = { ...vercel, VERCEL_ENV: "production", APP_URL: "https://app.acme.com" };
  expect(await load(set)).toEqual(both("https://app.acme.com"));
  expect(await load({})).toEqual(both("http://localhost:3000"));
});
