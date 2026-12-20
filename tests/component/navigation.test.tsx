import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { Link } from "@/components/ui/link";
import { dashboardNav, getCurrentNav, getVisibleNav } from "@/config/nav";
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
  it("finds the most specific current page", () => {
    const current = (path: string) => getCurrentNav(dashboardNav, path);
    expect(current("/dashboard")?.item.label).toBe("Overview");
    expect(current("/dashboard/admin")?.item.label).toBe("Users");
    expect(current("/dashboard/admin/roles/x")).toMatchObject({
      section: "Administration",
      item: { label: "Roles" },
    });
  });

  it("hides links and whole sections the user may not open", () => {
    const labels = (permissions: Parameters<typeof getVisibleNav>[1]) =>
      getVisibleNav(dashboardNav, permissions).flatMap((section) => [
        section.label,
        ...section.items.map((item) => item.label),
      ]);

    expect(labels([]).slice(0, 4)).toEqual([undefined, "Overview", "Account", "Public site"]);
    expect(labels(["admin:users"])).toContain("Users");
    expect(labels(["admin:users"])).not.toContain("Roles");
    expect(labels(PERMISSIONS)).toContain("Roles");
  });
});

describe("SidebarNav", () => {
  it("marks one page as current and keeps labels when collapsed", () => {
    state.pathname = "/dashboard/admin";
    render(<SidebarNav userPermissions={PERMISSIONS} collapsed />);
    const current = container.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toBe("Users");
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
