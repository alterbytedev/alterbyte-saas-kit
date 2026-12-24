import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getRoleLevels,
  getRolePermissions,
  PLATFORM_PERMISSIONS,
  ROLE_GROUPS,
  setRoleLevel,
  TENANT_ROLES,
} from "@/lib/rbac";
import { getPermissions } from "@/lib/server/permissions";

const { db } = vi.hoisted(() => ({
  db: { siteConfig: { findFirst: vi.fn() }, roleAccess: { findMany: vi.fn() }, tenantMember: { findUnique: vi.fn() } },
}));
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));

const levels = getRoleLevels();
const tenant = ROLE_GROUPS.find(({ permission }) => permission === "tenant:read")!;

describe("roles in a tenant", () => {
  it("each have everything the role below has", () => {
    const [admin, operator, viewer] = TENANT_ROLES.map((role) => getRolePermissions(role, levels));
    expect(admin).toEqual(expect.arrayContaining(operator));
    expect(operator).toEqual(expect.arrayContaining(viewer));
    expect(admin.sort()).toEqual(ROLE_GROUPS.flatMap((group) => [group.permission, ...group.actions.map((a) => a.permission)]).sort());
  });

  it("let a viewer open pages and change nothing", () => {
    const actions = ROLE_GROUPS.flatMap((group) => group.actions.map((action) => action.permission));
    expect(getRolePermissions("viewer", levels).filter((permission) => actions.includes(permission))).toEqual([]);
    expect(getRolePermissions("viewer", levels)).toContain("app:account");
  });

  it("never open a platform page, whatever is saved", () => {
    const saved = getRoleLevels(PLATFORM_PERMISSIONS.map((permission) => ({ permission, role: "viewer" })));
    for (const permission of PLATFORM_PERMISSIONS) expect(getRolePermissions("admin", saved)).not.toContain(permission);
  });

  it("use what was saved, ignore nonsense, and never allow an action without its page", () => {
    const saved = getRoleLevels([
      { permission: "tenant:read", role: "operator" },
      { permission: "tenant:manage", role: "viewer" },
      { permission: "app:dashboard", role: "king" },
      { permission: "made:up", role: "viewer" },
    ]);
    expect(saved["tenant:manage"]).toBe("operator");
    expect(saved["app:dashboard"]).toBe("viewer");
    expect(saved).not.toHaveProperty("made:up");
  });

  it("move a page and its actions together on the Roles page", () => {
    const closed = setRoleLevel(levels, tenant, "tenant:read", "admin");
    expect(closed["tenant:manage"]).toBe("admin");
    const opened = setRoleLevel(closed, tenant, "tenant:manage", "operator");
    expect(opened["tenant:read"]).toBe("operator");
    expect(opened["tenant:activity"]).toBe("admin");
  });
});

describe("getPermissions", () => {
  const inside = (role: string) => db.tenantMember.findUnique.mockResolvedValue({ role, tenant: { id: "c", name: "Acme" }, user: { superAdmin: false } });

  beforeEach(() => {
    vi.resetAllMocks();
    db.roleAccess.findMany.mockResolvedValue([]);
    db.siteConfig.findFirst.mockResolvedValue({ multiTenant: true });
  });

  it("gives a tenant admin nothing of the platform, and a super admin everything in a tenant they are in", async () => {
    inside("admin");
    expect(await getPermissions({ id: "a", superAdmin: false })).not.toContain("platform:users");
    inside("viewer");
    const superAdmin = await getPermissions({ id: "b", superAdmin: true });
    expect(superAdmin).toEqual(expect.arrayContaining([...PLATFORM_PERMISSIONS]));
    expect(superAdmin).toContain("tenant:manage");
  });

  it("gives nothing without a tenant, except the platform to a super admin", async () => {
    db.tenantMember.findUnique.mockResolvedValue(null);
    expect(await getPermissions({ id: "c", superAdmin: false })).toEqual([]);
    const open = await getPermissions({ id: "e", superAdmin: true });
    expect([...open].sort()).toEqual([...PLATFORM_PERMISSIONS, "app:account", "app:dashboard"].sort());
  });

  it("does not guess when the database fails", async () => {
    inside("admin");
    db.roleAccess.findMany.mockRejectedValue(new Error("down"));
    await expect(getPermissions({ id: "d", superAdmin: true })).rejects.toThrow("down");
  });
});
