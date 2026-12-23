import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FileUpload } from "@/components/ui/file-upload";

type Send = Parameters<typeof FileUpload<string>>[0]["upload"];
const upload = vi.fn<Send>();
const onChange = vi.fn();
let root: Root;
let container: HTMLElement;

const file = (name: string, size = 10) => new File([new Uint8Array(size)], name, { type: "application/pdf" });
const choose = (...files: File[]) =>
  act(async () => {
    const input = container.querySelector("input")!;
    Object.defineProperty(input, "files", { value: files, configurable: true });
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
const press = (label: string) =>
  act(async () => container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  upload.mockReset().mockImplementation(async ({ name }) => `key-${name}`);
  onChange.mockReset();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() => root.render(<FileUpload id="f" hint="PDF" accept=".pdf" maxSize={100} maxFiles={2} upload={upload} onChange={onChange} />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it("sends only files that fit the rules, and says why others do not", async () => {
  await choose(file("a.pdf"), file("b.exe"), file("c.pdf", 200), file("d.pdf"), file("e.pdf"));
  expect(upload.mock.calls.map(([{ name }]) => name)).toEqual(["a.pdf", "d.pdf"]);
  expect([...container.querySelectorAll("[role=alert]")].map((el) => el.textContent)).toEqual([
    "This kind of file is not allowed",
    "Larger than 100 B",
    "At most 2 files",
  ]);
  expect(onChange).toHaveBeenLastCalledWith(["key-a.pdf", "key-d.pdf"]);
  await press("Remove a.pdf");
  expect(onChange).toHaveBeenLastCalledWith(["key-d.pdf"]);
});

it("can try a failed file again", async () => {
  upload.mockRejectedValueOnce(new Error("No connection"));
  await choose(file("a.pdf"));
  expect(container.textContent).toContain("No connection");
  await press("Try a.pdf again");
  expect(container.textContent).toContain("Uploaded");
  expect(container.querySelector("[role=alert]")).toBeNull();
});

it("stops sending when someone cancels or leaves the page", async () => {
  const signals: AbortSignal[] = [];
  upload.mockImplementation((_, { signal }) => {
    signals.push(signal);
    return new Promise(() => {});
  });
  await choose(file("a.pdf"), file("b.pdf"));
  await press("Cancel a.pdf");
  expect(signals.map(({ aborted }) => aborted)).toEqual([true, false]);
  act(() => root.render(null));
  expect(signals[1].aborted).toBe(true);
});
