import { beforeEach, describe, expect, it, vi } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    siteConfig: { findFirst: vi.fn(), update: vi.fn() },
    tenant: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
    tenantMember: { createMany: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn(), count: vi.fn() },
    tenantInvite: { findFirst: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
    roleAccess: { findMany: vi.fn() },
    user: { findMany: vi.fn(), create: vi.fn() },
  },
}));
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));

import { getPermissions } from "@/lib/server/permissions";
import { isSignupAllowed, joinOnlyTenant, setMultiTenant } from "@/lib/server/services/tenancy.service";
import { createTenant, deleteTenant, removeMember } from "@/lib/server/services/tenant.service";
import { addUser } from "@/lib/server/services/user.service";
import { getPageName, getTenantWords } from "@/lib/tenant-words";

const configure = (multiTenant: boolean, extra: object = {}) =>
  db.siteConfig.findFirst.mockResolvedValue({ id: "site", multiTenant, signupEnabled: false, newUserRole: "viewer", ...extra });
const ana = { id: "ana", email: "Ana@example.com" };

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run: (tx: typeof db) => unknown) => run(db));
  db.tenant.findFirst.mockResolvedValue({ id: "only" });
  db.tenantInvite.findMany.mockResolvedValue([]);
  db.roleAccess.findMany.mockResolvedValue([]);
  db.user.findMany.mockResolvedValue([]);
});

describe("someone who signs up", () => {
  it("joins the only tenant with the role from the settings, never as admin", async () => {
    configure(false);
    await joinOnlyTenant(ana);
    expect(db.tenantMember.createMany.mock.calls[0][0].data).toEqual([{ userId: "ana", tenantId: "only", role: "viewer" }]);
    configure(false, { newUserRole: "operator" });
    await joinOnlyTenant(ana);
    expect(db.tenantMember.createMany.mock.calls[1][0].data[0].role).toBe("operator");
  });

  it("gets the role of their invitation, which is then used up", async () => {
    configure(false);
    db.tenantInvite.findMany.mockResolvedValue([
      { id: "i", email: "ana@example.com", role: "admin" },
      { id: "j", email: "bo@example.com", role: "operator" },
    ]);
    await joinOnlyTenant(ana);
    expect(db.tenantMember.createMany.mock.calls[0][0].data[0].role).toBe("admin");
    expect(db.tenantInvite.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["i"] } } });
  });

  it("joins nothing while there can be many tenants, or on a new site", async () => {
    configure(true);
    await joinOnlyTenant(ana);
    db.siteConfig.findFirst.mockResolvedValue(null);
    await joinOnlyTenant(ana);
    expect(db.tenantMember.createMany).not.toHaveBeenCalled();
  });

  it("is also someone that a super admin added", async () => {
    configure(false);
    db.user.create.mockResolvedValue(ana);
    await addUser("ana@example.com");
    expect(db.tenantMember.createMany).toHaveBeenCalledTimes(1);
  });

  it("needs an invitation when sign-up is closed, in both modes", async () => {
    for (const multiTenant of [true, false]) {
      configure(multiTenant);
      expect(await isSignupAllowed("ana@example.com")).toBe(false);
      db.tenantInvite.findMany.mockResolvedValueOnce([{ id: "i", role: "viewer", tenant: { name: "Acme" } }]);
      expect(await isSignupAllowed("ana@example.com")).toBe(true);
    }
  });
});

describe("turning multi-tenancy off", () => {
  it("is refused with more than one tenant, or none, and names them", async () => {
    configure(true);
    db.tenant.findMany.mockResolvedValue([{ name: "Acme" }, { name: "Other" }]);
    await expect(setMultiTenant(false)).rejects.toThrow("“Acme”, “Other”");
    db.tenant.findMany.mockResolvedValue([]);
    await expect(setMultiTenant(false)).rejects.toThrow("Create the tenant");
    expect(db.siteConfig.update).not.toHaveBeenCalled();
  });

  it("opens sign-up and brings in who was waiting, but not super admins", async () => {
    configure(true);
    db.tenant.findMany.mockResolvedValue([{ name: "Acme" }]);
    // What the change itself wrote, as the database would answer.
    db.siteConfig.update.mockImplementation(async () => configure(false));
    db.user.findMany.mockResolvedValue([ana]);
    await setMultiTenant(false);
    expect(db.siteConfig.update).toHaveBeenCalledWith({ where: { id: "site" }, data: { multiTenant: false, signupEnabled: true } });
    expect(db.user.findMany.mock.calls[0][0].where).toEqual({ superAdmin: false, membership: null });
    expect(db.tenantMember.createMany).toHaveBeenCalledTimes(1);
  });

  it("changes nothing when it is off already, so it does not open sign-up again", async () => {
    configure(false);
    await setMultiTenant(false);
    expect(db.siteConfig.update).not.toHaveBeenCalled();
  });
});

it("turning it on closes sign-up and moves nobody", async () => {
  configure(false);
  db.siteConfig.update.mockImplementation(async () => configure(true));
  db.user.findMany.mockResolvedValue([ana]);
  await setMultiTenant(true);
  expect(db.siteConfig.update).toHaveBeenCalledWith({ where: { id: "site" }, data: { multiTenant: true, signupEnabled: false } });
  expect(db.tenantMember.createMany).not.toHaveBeenCalled();
});

describe("with a single tenant", () => {
  beforeEach(() => {
    configure(false);
    db.tenantMember.findUnique.mockResolvedValue({ role: "operator", tenant: { id: "only", name: "Acme" }, user: { superAdmin: true } });
    db.tenantMember.count.mockResolvedValue(1);
  });

  it("no tenant is added or deleted, and nobody leaves", async () => {
    await expect(createTenant("New", "a@b.co")).rejects.toThrow("multi-tenancy is off");
    await expect(deleteTenant("only")).rejects.toThrow("multi-tenancy is off");
    await expect(removeMember("only", { id: "ana", superAdmin: false }, "ana")).rejects.toThrow("multi-tenancy is off");
    expect(db.tenant.create).not.toHaveBeenCalled();
    expect(db.tenant.deleteMany).not.toHaveBeenCalled();
    expect(db.tenantMember.deleteMany).not.toHaveBeenCalled();
  });

  it("even a super admin has no page for tenants, and roles stay the same", async () => {
    const permissions = await getPermissions({ id: "s", superAdmin: true });
    expect(permissions).not.toContain("platform:tenants");
    expect(permissions).toContain("platform:users");
    expect(permissions).toContain("tenant:read");
  });
});

it("the word tenant is only for apps with many", () => {
  const page = { label: "Tenant", permission: "tenant:read" };
  expect(getPageName(page, getTenantWords(true))).toBe("Tenant");
  expect(JSON.stringify([Object.values(getTenantWords(false).roles), getPageName(page, getTenantWords(false))])).not.toMatch(/tenant/i);
});
