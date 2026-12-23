import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Calendar } from "@/components/ui/calendar";

const onSelect = vi.fn();
let root: Root;
let container: HTMLElement;

const focused = () => document.activeElement?.getAttribute("aria-label");
const press = (key: string) =>
  act(async () => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
const click = () => act(async () => (document.activeElement as HTMLElement).click());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  onSelect.mockReset();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() => root.render(<Calendar autoFocus from="2027-01-31" to="2027-01-31" min="2027-02-10" onSelect={onSelect} />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it("is used with the keyboard, also from a day that cannot be chosen", async () => {
  expect(focused()).toBe("Sunday, 31 January 2027");
  await click();
  expect(onSelect).not.toHaveBeenCalled();
  await press("PageDown");
  expect(focused()).toBe("Sunday, 28 February 2027");
  await press("ArrowUp");
  await press("Home");
  expect(focused()).toBe("Monday, 15 February 2027");
  await click();
  expect(onSelect).toHaveBeenCalledWith("2027-02-15");
});
