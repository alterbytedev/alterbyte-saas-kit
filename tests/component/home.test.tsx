import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { isSignupEnabled } = vi.hoisted(() => ({ isSignupEnabled: vi.fn() }));
vi.mock("@/lib/server/site-config", () => ({ isSignupEnabled }));

import HomePage from "@/app/home/page";
import { Building } from "@/components/home/Building";
import { Features } from "@/components/home/Features";
import { Questions } from "@/components/home/Questions";
import { Start } from "@/components/home/Start";
import { Systems } from "@/components/home/Systems";
import { homeContent } from "@/config/home";
import { marketingNavLinks } from "@/config/site";

async function show(signupEnabled: boolean) {
  isSignupEnabled.mockResolvedValue(signupEnabled);
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(await HomePage());
  return page;
}

describe("homepage", () => {
  it("shows all text, also of closed tabs, and its links to parts of the page work", async () => {
    const page = await show(true);
    const { hero, features, systems, building, start, questions } = homeContent;
    expect(page.querySelector("h1")?.textContent).toBe(hero.title);
    const texts = [
      ...features.areas.flatMap(({ title, items }) => [title, ...items.map((item) => item.text)]),
      ...systems.talks.flatMap(({ text, messages }) => [text, ...messages.map((message) => message.text)]),
      ...[...systems.items, ...building.items].map(({ text }) => text),
      ...building.steps.flatMap(({ prompts, runs }) => [...prompts, ...runs]),
      building.shortcut.command,
      ...start.steps,
      ...questions.items.map(({ answer }) => answer),
    ];
    for (const text of texts) expect(page.textContent).toContain(text);
    for (const { href } of marketingNavLinks) {
      const part = href.split("#")[1];
      if (part) expect(page.querySelector(`#${part}`), href).not.toBeNull();
    }
  });

  it("says that the areas stand below each other, so the up and down keys work", async () => {
    expect((await show(true)).querySelector("#features [role=tablist]")?.getAttribute("aria-orientation")).toBe("vertical");
  });

  it("does not offer sign-up while it is closed", async () => {
    expect((await show(true)).querySelector('a[href="/signup"]')).not.toBeNull();
    expect((await show(false)).querySelector('a[href="/signup"]')).toBeNull();
  });

  it("hides a part without items", () => {
    const html = renderToStaticMarkup(
      <>
        <Features content={{ ...homeContent.features, areas: [] }} />
        <Systems content={{ ...homeContent.systems, talks: [] }} />
        <Building content={{ ...homeContent.building, steps: [] }} />
        <Start content={{ ...homeContent.start, steps: [] }} />
        <Questions content={{ ...homeContent.questions, items: [] }} />
      </>
    );
    expect(html).toBe("");
  });
});
