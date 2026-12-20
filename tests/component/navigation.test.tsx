import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { Link } from "@/components/ui/link";
import {
  dashboardNavItems,
  getActiveHref,
  getVisibleNavItems,
} from "@/config/nav";
import { PERMISSIONS } from "@/lib/rbac";

const state = vi.hoisted(() => ({ pathname: "/dashboard", pending: false }));

vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }));
vi.mock("next/link", () => ({
  default: (props: React.ComponentProps<"a">) => <a {...props} />,
  useLinkStatus: () => ({ pending: state.pending }),
}));

let root: Root;
let container: HTMLElement;

function render(ui: ReactNode) {
  act(() => root.render(ui));
}

function click(element: Element | null | undefined) {
  if (!element) throw new Error("Element to click was not found");
  act(() => {
    element.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true })
    );
  });
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  state.pathname = "/dashboard";
  state.pending = false;
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("nav helpers", () => {
  it("highlights only the most specific link", () => {
    expect(getActiveHref(dashboardNavItems, "/dashboard")).toBe("/dashboard");
    expect(getActiveHref(dashboardNavItems, "/dashboard/admin")).toBe(
      "/dashboard/admin"
    );
    expect(getActiveHref(dashboardNavItems, "/dashboard/admin/x")).toBe(
      "/dashboard/admin"
    );
  });

  it("hides links and children the user may not open", () => {
    const labels = (permissions: Parameters<typeof getVisibleNavItems>[1]) =>
      getVisibleNavItems(dashboardNavItems, permissions).flatMap((item) => [
        item.label,
        ...(item.children ?? []).map((child) => child.label),
      ]);

    expect(labels([])).toEqual(["Overview", "Home Page"]);
    expect(labels(["admin:users"])).not.toContain(
      "Example Protected (free to delete)"
    );
    expect(labels(PERMISSIONS)).toContain("Example Protected (free to delete)");
  });
});

describe("SidebarNav", () => {
  it("marks one page as current and toggles a group with one click", () => {
    state.pathname = "/dashboard/protected-example";
    render(<SidebarNav userPermissions={PERMISSIONS} />);

    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);

    const group = container.querySelector("button");
    expect(group?.getAttribute("aria-expanded")).toBe("true");
    click(group);
    expect(group?.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps labels for screen readers and expands from a group when collapsed", () => {
    const onExpand = vi.fn();
    render(
      <SidebarNav userPermissions={PERMISSIONS} collapsed onExpand={onExpand} />
    );
    expect(container.querySelector("a")?.textContent).toBe("Overview");
    click(container.querySelector("button"));
    expect(onExpand).toHaveBeenCalledOnce();
  });
});

describe("MobileMenu", () => {
  it("opens from the button and closes when a link is tapped", () => {
    render(
      <MobileMenu title="Menu">
        <Link href="#target">Target</Link>
      </MobileMenu>
    );
    const dialog = container.querySelector("dialog");
    expect(dialog?.open).toBe(false);

    click(container.querySelector('[aria-label="Open menu"]'));
    expect(dialog?.open).toBe(true);

    click(dialog?.querySelector("a"));
    expect(dialog?.open).toBe(false);
  });
});

describe("Link", () => {
  it("shows the loading bar only while navigating", () => {
    const bar = () => document.querySelector('[data-slot="loading-bar"]');
    render(<Link href="/a">A</Link>);
    expect(bar()).toBeNull();

    state.pending = true;
    render(<Link href="/a">A</Link>);
    expect(bar()).not.toBeNull();
  });
});
