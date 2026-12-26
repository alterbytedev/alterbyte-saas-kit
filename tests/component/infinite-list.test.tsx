import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { InfiniteList } from "@/components/ui/infinite-list";

interface Row {
  id: string;
}

let root: Root;
let container: HTMLElement;
let observed: ((entries: { isIntersecting: boolean }[]) => void) | null;
let observing = 0;
const fetchMock = vi.fn();

const pages: Record<string, unknown> = {
  "": { items: [{ id: "a" }, { id: "b" }], next: "2" },
  "2": { items: [{ id: "c" }], next: null },
};

const text = () => container.textContent ?? "";
const button = (label: string) => [...container.querySelectorAll("button")].find((el) => el.textContent === label);
const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 60)));
const render = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() =>
    root.render(
      <QueryClientProvider client={client}>
        <InfiniteList<Row>
          url="/api/test/rows"
          label="Rows"
          getKey={(row) => row.id}
          empty={<p>Nothing here</p>}
          renderItem={(row) => <span>row {row.id}</span>}
        />
      </QueryClientProvider>
    )
  );
};

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  observed = null;
  observing = 0;
  class FakeObserver {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      observed = callback;
    }
    observe() {
      observing += 1;
    }
    disconnect() {
      observing -= 1;
    }
  }
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string) => {
    const cursor = new URL(url, "http://x").searchParams.get("cursor") ?? "";
    return new Response(JSON.stringify({ data: pages[cursor] }), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  vi.stubGlobal("fetch", fetchMock);
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("InfiniteList", () => {
  it("shows the first page and says there is more", async () => {
    render();
    await flush();
    expect(text()).toContain("row a");
    expect(text()).toContain("row b");
    expect(button("Load more")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("loads the next page when the end of the list comes into view", async () => {
    render();
    await flush();
    act(() => observed?.([{ isIntersecting: true }]));
    await flush();
    expect(fetchMock.mock.calls[1][0]).toContain("cursor=2");
    expect(text()).toContain("row c");
    expect(text()).toContain("All 3 shown");
    expect(button("Load more")).toBeUndefined();
  });

  it("loads with the button too, for the keyboard", async () => {
    render();
    await flush();
    act(() => button("Load more")!.click());
    await flush();
    expect(text()).toContain("row c");
  });

  it("does not load twice at once", async () => {
    render();
    await flush();
    act(() => {
      observed?.([{ isIntersecting: true }]);
      observed?.([{ isIntersecting: true }]);
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows an error with a way to try again", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: pages[""] }), { status: 200 }));
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: "Too many requests" }), { status: 429 }));
    render();
    await flush();
    act(() => button("Load more")!.click());
    await flush();
    expect(text()).toContain("Too many requests");
    expect(button("Try again")).toBeTruthy();
    // The end of the list is still in view. Only the button may ask again.
    expect(observing).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows the empty text when there are no rows", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: { items: [], next: null } }), { status: 200 }));
    render();
    await flush();
    expect(text()).toContain("Nothing here");
  });
});
