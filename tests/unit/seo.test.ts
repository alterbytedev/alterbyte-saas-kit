import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import manifest from "@/app/manifest";

describe("search engines and install", () => {
  it("keeps the dashboard, the API and the surveys out of search", () => {
    const rules = robots().rules as { disallow: string[]; allow: string };
    for (const path of ["/dashboard", "/api", "/survey", "/login"]) expect(rules.disallow).toContain(path);
    expect(rules.allow).toBe("/");
  });

  it("lists the public pages with full addresses", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((url) => /^https?:\/\//.test(url))).toBe(true);
    expect(urls.some((url) => url.endsWith("/home"))).toBe(true);
  });

  it("is installable as a standalone app", () => {
    const app = manifest();
    expect(app.display).toBe("standalone");
    expect(app.icons?.map(({ sizes, purpose }) => `${sizes} ${purpose ?? "any"}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
    for (const { src } of app.icons ?? []) expect(existsSync(`public${src}`), src).toBe(true);
  });
});
