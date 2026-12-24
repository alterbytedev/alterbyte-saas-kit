import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAutoSave } from "@/hooks/use-auto-save";
import type { ActionResult } from "@/lib/forms";

vi.mock("@/lib/browser-errors", () => ({ explainError: () => "No connection" }));

const save = vi.fn<(text: string) => Promise<ActionResult>>();
let text = "";
let auto: ReturnType<typeof useAutoSave<string>>;
let root: Root;

function Editor() {
  const current = useAutoSave(() => text, save);
  useEffect(() => {
    auto = current;
  });
  return null;
}
const write = (next: string) =>
  act(async () => {
    text = next;
    auto.change();
  });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  save.mockReset().mockResolvedValue(undefined);
  root = createRoot(document.createElement("div"));
  act(() => root.render(<Editor />));
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("saves once, after the typing stops", async () => {
  await write("a");
  await wait(1500);
  await write("ab");
  await wait(1500);
  expect(save).not.toHaveBeenCalled();
  await wait(500);
  expect(save.mock.calls).toEqual([["ab"]]);
  expect(auto.status).toBe("saved");
});

it("waits for a slow save, then saves the newest text", async () => {
  let finish = () => {};
  save.mockImplementationOnce(() => new Promise((resolve) => (finish = () => resolve(undefined))));
  await write("old");
  await wait(2000);
  await write("new");
  await wait(5000);
  expect(save).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  expect(save.mock.calls).toEqual([["old"], ["new"]]);
  expect(auto.status).toBe("saved");
});

it.each([
  ["refuses", () => Promise.resolve({ error: "No connection" })],
  ["breaks", () => Promise.reject(new Error("x"))],
])("keeps saying so when the server %s, and can try again", async (_name, answer) => {
  save.mockImplementationOnce(answer);
  await write("a");
  await wait(2000);
  expect(auto).toMatchObject({ status: "failed", error: "No connection" });
  const leave = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(leave);
  expect(leave.defaultPrevented).toBe(true);
  await act(() => auto.saveNow());
  expect(save).toHaveBeenLastCalledWith("a");
  expect(auto.status).toBe("saved");
});

it("saves what is left when someone goes to another page", async () => {
  await write("a");
  await act(async () => root.render(null));
  expect(save).toHaveBeenCalledWith("a");
});
