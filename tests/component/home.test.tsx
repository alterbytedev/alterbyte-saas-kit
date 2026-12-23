import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { isSignupEnabled } = vi.hoisted(() => ({ isSignupEnabled: vi.fn() }));
vi.mock("@/lib/server/site-config", () => ({ isSignupEnabled }));

import HomePage from "@/app/home/page";
import { Features, Included } from "@/components/home/Features";
import { Questions } from "@/components/home/Questions";
import { Start } from "@/components/home/Start";
import { homeContent } from "@/config/home";
import { marketingNavLinks } from "@/config/site";

async function show(signupEnabled: boolean) {
  isSignupEnabled.mockResolvedValue(signupEnabled);
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(await HomePage());
  return page;
}

describe("homepage", () => {
  it("shows all text of home.ts, and its links to parts of the page work", async () => {
    const page = await show(true);
    const { hero, features, included, start, questions } = homeContent;
    expect(page.querySelector("h1")?.textContent).toBe(hero.title);
    const texts = [
      ...features.items.map(({ title }) => title),
      ...included.items.map(({ title }) => title),
      ...start.steps,
      ...questions.items.map(({ answer }) => answer),
    ];
    for (const text of texts) expect(page.textContent).toContain(text);
    for (const { href } of marketingNavLinks) {
      const part = href.split("#")[1];
      if (part) expect(page.querySelector(`#${part}`), href).not.toBeNull();
    }
  });

  it("does not offer sign-up while it is closed", async () => {
    expect((await show(true)).querySelector('a[href="/signup"]')).not.toBeNull();
    expect((await show(false)).querySelector('a[href="/signup"]')).toBeNull();
  });

  it("hides a part without items", () => {
    const html = renderToStaticMarkup(
      <>
        <Features content={{ ...homeContent.features, items: [] }} />
        <Included content={{ ...homeContent.included, items: [] }} />
        <Start content={{ ...homeContent.start, steps: [] }} />
        <Questions content={{ ...homeContent.questions, items: [] }} />
      </>
    );
    expect(html).toBe("");
  });
});
