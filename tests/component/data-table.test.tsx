import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/ui/data-table";

vi.hoisted(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
});

type Row = { id: string; name: string; role: string };

const rows: Row[] = [
  { id: "1", name: "Citra", role: "admin" },
  { id: "2", name: "Amir", role: "viewer" },
  { id: "3", name: "Budi", role: "viewer" },
];

let container: HTMLDivElement;
let root: Root;
const onRowSelect = vi.fn();

const names = () =>
  [...container.querySelectorAll("tbody tr")].map(
    (row) => row.querySelector("td")?.textContent
  );
const button = (label: string) =>
  [...container.querySelectorAll("button")].find(
    (el) => el.textContent?.trim() === label
  )!;

function change(el: HTMLInputElement | HTMLSelectElement, value: string) {
  const proto = Object.getPrototypeOf(el);
  act(() => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
    el.dispatchEvent(
      new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })
    );
  });
}

beforeEach(() => {
  onRowSelect.mockClear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() =>
    root.render(
      <DataTable
        data={rows}
        getRowId={(row) => row.id}
        columns={[
          {
            key: "name",
            header: "Name",
            sortValue: (row) => row.name,
            cell: (row) => row.name,
          },
          { key: "role", header: "Role", cell: (row) => row.role },
        ]}
        searchText={(row) => row.name}
        filters={[
          {
            key: "role",
            label: "Role",
            value: (row) => row.role,
            options: [
              { value: "admin", label: "Admin" },
              { value: "viewer", label: "Viewer" },
            ],
          },
        ]}
        pageSize={2}
        onRowSelect={onRowSelect}
      />
    )
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("DataTable", () => {
  it("sorts both ways from the column header", () => {
    expect(names()).toEqual(["Citra", "Amir"]);
    act(() => button("Name").click());
    expect(names()).toEqual(["Amir", "Budi"]);
    act(() => button("Name").click());
    expect(names()).toEqual(["Citra", "Budi"]);
  });

  it("returns to the first page when a search narrows the list", () => {
    act(() => button("Next").click());
    expect(names()).toEqual(["Budi"]);
    change(container.querySelector("input")!, "ami");
    expect(names()).toEqual(["Amir"]);
  });

  it("filters rows and says when nothing matches", () => {
    change(container.querySelector("select")!, "admin");
    expect(names()).toEqual(["Citra"]);
    change(container.querySelector("input")!, "budi");
    expect(container.textContent).toContain("Nothing matches your search.");
  });

  it("selects a row once from its keyboard target", () => {
    act(() => button("Amir").click());
    expect(onRowSelect).toHaveBeenCalledExactlyOnceWith(rows[1]);
  });

  it("offers bulk actions for ticked rows, across pages, until cleared", () => {
    const onBulk = vi.fn();
    act(() =>
      root.render(
        <DataTable
          data={rows}
          getRowId={(row) => row.id}
          columns={[
            { key: "name", header: "Name", sortValue: (row) => row.name, cell: (row) => row.name },
          ]}
          pageSize={2}
          bulkActions={(ids, clear) => (
            <button type="button" onClick={() => { onBulk(ids); clear(); }}>
              Archive
            </button>
          )}
        />
      )
    );
    const tick = (label: string) =>
      act(() => container.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!.click());

    expect(button("Archive")).toBeUndefined();
    tick("Select Citra");
    act(() => button("Next").click());
    tick("Select all rows on this page");
    expect(container.textContent).toContain("2 selected");
    act(() => button("Archive").click());
    expect(onBulk).toHaveBeenCalledExactlyOnceWith(["1", "3"]);
    expect(button("Archive")).toBeUndefined();
  });
});
