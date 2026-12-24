import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { updateRoleLevels } = vi.hoisted(() => ({ updateRoleLevels: vi.fn() }));
vi.mock("@/lib/server/platform-actions", () => ({ updateRoleLevels }));

import { RoleMatrix } from "@/components/dashboard/platform/RoleMatrix";
import { RoleGuide } from "@/components/dashboard/tenant/RoleGuide";
import { getRoleLevels } from "@/lib/rbac";
import { getTenantWords } from "@/lib/tenant-words";

let root: Root;
let host: HTMLElement;
const box = (name: string) => host.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!;
const button = (text: string) => [...host.querySelectorAll("button")].find((b) => b.textContent === text)!;
const level = (permission: string) =>
  [...host.querySelectorAll<HTMLInputElement>("[name=levels]")].map((i) => i.value).find((v) => v.startsWith(`${permission}=`));
const click = (element: HTMLElement) => act(async () => element.click());

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  updateRoleLevels.mockReset().mockResolvedValue({ success: true });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () => root.render(<RoleMatrix levels={getRoleLevels()} />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const INVITE = "Manage people with a lower role, change the name";

describe("RoleMatrix", () => {
  it("moves the ticks of higher roles along, and never takes one from the tenant admin", async () => {
    for (const rank of ["Super admin", "Tenant admin"]) expect(box(`${rank}: ${INVITE}`)).toMatchObject({ checked: true, disabled: true });
    expect(box(`Operator: ${INVITE}`).checked).toBe(false);
    await click(box(`Viewer: ${INVITE}`));
    expect(box(`Operator: ${INVITE}`).checked).toBe(true);
    await click(box(`Operator: ${INVITE}`));
    expect(box(`Viewer: ${INVITE}`).checked).toBe(false);
    expect(level("tenant:manage")).toBe("tenant:manage=admin");
  });

  it("does not let an action stay open when its page closes", async () => {
    await click(box("Operator: Open Tenant"));
    expect(level("tenant:read")).toBe("tenant:read=admin");
    expect(level("tenant:manage")).toBe("tenant:manage=admin");
  });

  it("saves only a change, everything at once, and can go back to the defaults", async () => {
    expect(button("Save changes").disabled).toBe(true);
    await click(box(`Operator: ${INVITE}`));
    await click(button("Save changes"));
    const sent = updateRoleLevels.mock.calls[0][0].getAll("levels");
    expect(sent).toContain("tenant:manage=operator");
    expect(sent).toHaveLength(Object.keys(getRoleLevels()).length);
    await click(button("Reset to default"));
    expect(level("tenant:manage")).toBe("tenant:manage=admin");
  });

  it("has no platform page", () => {
    expect(host.textContent).not.toContain("Site settings");
  });
});

it("RoleGuide says what each role adds, from the same settings", () => {
  const html = renderToStaticMarkup(
    <RoleGuide words={getTenantWords(true)} levels={getRoleLevels([{ permission: "tenant:activity", role: "operator" }])} current="viewer" />
  );
  const [, , operator, admin] = html.split("<li class=\"rounded");
  expect(operator).toContain("See who changed what");
  expect(admin).toContain(INVITE);
  expect(admin).not.toContain("See who changed what");
  expect(html).toContain("Your role");
});
