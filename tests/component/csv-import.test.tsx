import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { findCommands } from "@/components/ui/command-palette";
import { CsvImport } from "@/components/ui/csv-import";

const schema = z.object({ name: z.string("Enter a name"), stock: z.coerce.number("Enter a number").optional() });
const onImport = vi.fn(async () => ({ success: true }));
let root: Root;
let container: HTMLElement;

const text = () => container.textContent ?? "";
const button = (label: string) => [...container.querySelectorAll("button")].find((el) => el.textContent?.startsWith(label))!;
const press = (label: string) => act(async () => button(label).click());
const choose = (content: BlobPart, name = "list.csv") =>
  act(async () => {
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    Object.defineProperty(input, "files", { value: [new File([content], name)], configurable: true });
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  onImport.mockClear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() =>
    root.render(
      <CsvImport
        id="f"
        schema={schema}
        fields={[
          { key: "name", label: "Name", example: "Box", aliases: ["Item name"] },
          { key: "stock", label: "In stock", example: "12" },
        ]}
        exampleName="example.csv"
        onImport={onImport}
        maxRows={3}
      />
    )
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("CsvImport", () => {
  it("matches columns by their other names, leaves out wrong rows and says where they are", async () => {
    await choose("ITEM-NAME,In Stock\nBox,12\n,5\nTape,many\n");
    await press("Check 3 rows");
    expect(text()).toContain("1 of 3 rows are ready");
    expect(text()).toContain("3NameEnter a name");
    expect(text()).toContain("4In stockEnter a number");
    await press("Import 1 row");
    expect(onImport).toHaveBeenCalledWith([{ name: "Box", stock: 12 }]);
    expect(text()).toContain("1 row imported");
  });

  it("does not go on without a required column", async () => {
    await choose("Other\nx\n");
    expect(text()).toContain("Still to match: Name");
    expect(button("Check").disabled).toBe(true);
  });

  it("refuses other files, empty ones and too many rows", async () => {
    await choose("PK", "list.xlsx");
    expect(text()).toContain("Choose a CSV file");
    await choose("Name\n");
    expect(text()).toContain("no rows");
    await choose("Name\na\nb\nc\nd\n");
    expect(text()).toContain("more than 3 rows");
  });

  it("reads the old Windows letters of Excel", async () => {
    await choose(new Uint8Array([...Buffer.from("Name\nK"), 0xf6, ...Buffer.from("ln\n")]));
    expect(text()).toContain("Köln");
  });
});

describe("findCommands", () => {
  const item = (label: string, group = "", keywords = "") => ({ id: label, label, group, keywords, onSelect: () => {} });
  const items = [item("Protected page"), item("Roles", "Administration"), item("Sign out", "Account", "log out")];
  const find = (query: string) => findCommands(items, query).map(({ label }) => label);

  it("needs every word, and puts names that start with the text first", () => {
    expect(find("ro")).toEqual(["Roles", "Protected page"]);
    expect(find("admin rol")).toEqual(["Roles"]);
    expect(find("LOG")).toEqual(["Sign out"]);
    expect(find("nothing")).toEqual([]);
    expect(find(" ")).toHaveLength(3);
  });
});
