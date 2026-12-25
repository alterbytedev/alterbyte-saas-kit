/**
 * How long a screen stays still after someone does something, on a device
 * four times slower than this computer and with a full database. Google calls it INP.
 */
import { existsSync } from "node:fs";
import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp } from "./app";
import { makeReport } from "./report";

/** Up to 200 people feel that it reacts at once. The rest is room for a computer that is slower or busy. */
const LIMIT = 300;
const SLOWER = 4;

/** What people do most, on the pages with the most to redraw. */
const ACTIONS: { name: string; path: string; prepare?: (page: Page) => Promise<void>; act: (page: Page) => Promise<void> }[] = [
  {
    name: "Search in 300 members",
    path: "/dashboard/tenant",
    act: (page) => page.getByRole("searchbox", { name: "Search members" }).pressSequentially("person 12", { delay: 40 }),
  },
  {
    name: "Sort 300 members",
    path: "/dashboard/tenant",
    act: (page) => page.getByRole("button", { name: "Name", exact: true }).click(),
  },
  {
    name: "Search in all users",
    path: "/dashboard/platform/users",
    act: (page) => page.getByRole("searchbox").first().pressSequentially("person 12", { delay: 40 }),
  },
  {
    name: "Find a page with Ctrl+K",
    path: "/dashboard",
    prepare: async (page) => {
      await page.keyboard.press("Control+k");
      await page.getByRole("combobox", { name: "Search pages" }).waitFor();
    },
    act: (page) => page.keyboard.type("sett", { delay: 40 }),
  },
  {
    name: "Open and close the panel to add a member",
    path: "/dashboard/tenant",
    act: async (page) => {
      await page.getByRole("button", { name: "Add member" }).click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
    },
  },
  // samples:start
  {
    name: "Write in an article",
    path: "/dashboard/samples/article",
    prepare: (page) => page.getByRole("textbox", { name: "Text", exact: true }).click(),
    act: (page) => page.keyboard.type("Some more words", { delay: 40 }),
  },
  {
    name: "Tick all rows of a table",
    path: "/dashboard/samples/tables",
    act: (page) => page.getByRole("checkbox", { name: "Select all rows on this page" }).first().click(),
  },
  // samples:end
];

let app: Awaited<ReturnType<typeof startApp>>;
let browser: Browser;

describe.skipIf(!existsSync(chromium.executablePath()))("the screen reacts at once", () => {
  const report = makeReport(["action", "ms"]);

  beforeAll(async () => {
    app = await startApp();
    browser = await chromium.launch();
  });
  afterAll(async () => {
    await browser?.close();
    await app?.stop();
  });

  it.each(ACTIONS)("$name", async ({ name, path, prepare, act }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addCookies(app.cookie.split("; ").map((cookie) => {
      const at = cookie.indexOf("=");
      return { name: cookie.slice(0, at), value: cookie.slice(at + 1), url: app.address };
    }));
    const page = await context.newPage();
    // From the press until the next picture on the screen, as the browser itself measures it.
    await page.addInitScript(() => {
      const times: number[] = [];
      Object.assign(window, { times });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if ((entry as PerformanceEventTiming & { interactionId?: number }).interactionId) times.push(entry.duration);
      }).observe({ type: "event", durationThreshold: 16, buffered: true } as PerformanceObserverInit);
    });
    await page.goto(app.address + path, { waitUntil: "networkidle" });
    const slow = await context.newCDPSession(page);
    await slow.send("Emulation.setCPUThrottlingRate", { rate: SLOWER });
    await prepare?.(page);
    await page.waitForTimeout(300);
    await page.evaluate(() => ((window as unknown as { times: number[] }).times.length = 0));

    let slowest = Infinity;
    // The best of three: the computer being busy makes one slower, never faster.
    for (let time = 0; time < 3; time++) {
      await act(page);
      await page.waitForTimeout(400);
      const times = await page.evaluate(() => (window as unknown as { times: number[] }).times.splice(0));
      slowest = Math.min(slowest, Math.max(0, ...times));
      if (slowest <= LIMIT) break;
    }
    await context.close();
    report(name, slowest);
    expect(slowest, `${name}: the screen stands still for ${slowest} ms. Draw fewer rows, or use useDeferredValue for the slow part. See docs/ai/speed.md`).toBeLessThanOrEqual(LIMIT);
  });
});
