import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionPicker } from "@/components/dashboard/PermissionPicker";

vi.mock("@/lib/rbac", () => ({
  PERMISSION_GROUPS: [
    {
      permission: "invoice:read",
      label: "Invoices",
      pages: [{ label: "Invoices", href: "/dashboard/invoices" }],
      actions: [{ permission: "invoice:create", label: "Add" }],
    },
    {
      permission: "report:read",
      label: "Reports",
      pages: [{ label: "Reports", href: "/dashboard/reports" }],
      actions: [],
    },
  ],
}));

let root: Root;
let form: HTMLFormElement;

const box = (label: string) =>
  [...form.querySelectorAll("label")].find((l) => l.textContent === label)?.querySelector("input");
const click = (label: string) => act(() => box(label)?.click());
const sent = () => new FormData(form).getAll("permissions");

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  form = document.body.appendChild(document.createElement("form"));
  root = createRoot(form);
  act(() => root.render(<PermissionPicker defaultValue={["report:read"]} />));
});

afterEach(() => {
  act(() => root.unmount());
  form.remove();
  vi.unstubAllGlobals();
});

describe("PermissionPicker", () => {
  it("opens the page with an action, and drops the action with the page", () => {
    click("Add");
    expect(sent().sort()).toEqual(["invoice:create", "invoice:read", "report:read"]);
    click("Invoices");
    expect(sent()).toEqual(["report:read"]);
  });

  it("finds pages by address and still sends the hidden ones", () => {
    const search = form.querySelector<HTMLInputElement>('input[type="search"]');
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(search, "/invoices");
      search?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(box("Invoices")).toBeTruthy();
    expect(box("Reports")).toBeFalsy();
    expect(sent()).toEqual(["report:read"]);
  });
});
