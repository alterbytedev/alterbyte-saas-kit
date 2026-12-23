import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ServerTable } from "@/components/ui/server-table";
import { useServerTable } from "@/hooks/use-server-table";

type Row = { id: string; name: string };

/** Stands in for the API: pages and searches like the real one. */
let rows: Row[];
let asked: URLSearchParams[];
let client: QueryClient;
let root: Root;
let container: HTMLElement;

function List() {
  const list = useServerTable<Row>("things", { pageSize: 2 });
  return (
    <ServerTable
      list={list}
      columns={[{ key: "name", header: "Name", sortable: true, cell: (row) => row.name }]}
      getRowId={(row) => row.id}
      hasSearch
      empty={<p>Nothing at all</p>}
    />
  );
}

const text = () => container.textContent ?? "";
const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const click = async (label: string) => {
  act(() => [...container.querySelectorAll("button")].find((b) => b.textContent === label)!.click());
  await settle();
};

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  asked = [];
  rows = ["a", "b", "c", "d", "e"].map((id) => ({ id, name: `Thing ${id}` }));
  vi.stubGlobal("fetch", async (url: string) => {
    const params = new URL(url, "http://localhost").searchParams;
    asked.push(params);
    const found = rows.filter(({ name }) => name.includes(params.get("_search") ?? ""));
    return Response.json({ data: found.slice(Number(params.get("_start")), Number(params.get("_end"))), total: found.length });
  });
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() => root.render(<QueryClientProvider client={client}><List /></QueryClientProvider>));
  await settle();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ServerTable", () => {
  it("goes back a page when the last row of the last page is deleted", async () => {
    await click("Next");
    await click("Next");
    expect(text()).toContain("Thing e");
    rows.pop();
    await act(() => client.invalidateQueries());
    await settle();
    expect(text()).toContain("Thing d");
    expect(text()).toContain("3–4 of 4");
    expect(text()).not.toContain("Nothing at all");
  });

  it("asks once after typing, from page one, and tells no match from no records", async () => {
    await click("Next");
    const before = asked.length;
    const input = container.querySelector("input")!;
    for (const value of ["z", "zz"]) {
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    await settle(400);
    await settle();
    expect(asked.slice(before).map((params) => [params.get("_search"), params.get("_start")])).toEqual([["zz", "0"]]);
    expect(text()).toContain("Nothing matches your search");
  });

  it("sorts through the API", async () => {
    await click("Name");
    expect([asked.at(-1)!.get("_sort"), asked.at(-1)!.get("_order")]).toEqual(["name", "asc"]);
    await click("Name");
    expect(asked.at(-1)!.get("_order")).toBe("desc");
  });

  it("shows the place for no records only when there are none", async () => {
    rows = [];
    await act(() => client.invalidateQueries());
    await settle();
    expect(text()).toBe("Nothing at all");
  });
});
