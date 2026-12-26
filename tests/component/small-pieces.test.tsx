import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Accordion } from "@/components/ui/accordion";
import { Banner } from "@/components/ui/banner";
import { StarRating } from "@/components/ui/star-rating";

let root: Root;
let container: HTMLElement;

beforeEach(() => {
  window.localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("StarRating", () => {
  it("offers one radio per star, and the default one is checked", () => {
    act(() => root.render(<StarRating name="rating" label="How was it?" defaultValue={4} />));
    const radios = container.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(radios).toHaveLength(5);
    expect(container.querySelector<HTMLInputElement>('input[value="4"]')?.checked).toBe(true);
    expect(container.querySelector("legend")?.textContent).toBe("How was it?");
  });

  it("can be turned off as a whole", () => {
    act(() => root.render(<StarRating name="rating" label="Rate" disabled />));
    expect(container.querySelector("fieldset")?.disabled).toBe(true);
  });
});

describe("Accordion", () => {
  it("shows every title, and only the item marked open shows its answer", () => {
    act(() =>
      root.render(
        <Accordion
          items={[
            { title: "First", content: "one", open: true },
            { title: "Second", content: "two" },
          ]}
        />,
      ),
    );
    const panels = container.querySelectorAll("details");
    expect(panels).toHaveLength(2);
    expect(panels[0].open).toBe(true);
    expect(panels[1].open).toBe(false);
    expect(container.textContent).toContain("Second");
  });
});

describe("Banner", () => {
  it("stays closed for this browser once it is closed", async () => {
    act(() => root.render(<Banner id="news">Something new</Banner>));
    expect(container.textContent).toContain("Something new");
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Close"]')?.click());
    expect(window.localStorage.getItem("banner:news")).toBe("closed");
    expect(container.textContent).not.toContain("Something new");
  });

  it("is hidden from the first render when it was closed before", () => {
    window.localStorage.setItem("banner:old", "closed");
    act(() => root.render(<Banner id="old">Old news</Banner>));
    expect(container.textContent).not.toContain("Old news");
  });
});
