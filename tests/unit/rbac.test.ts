import { beforeEach, describe, expect, it, vi } from "vitest";
import { canManage, ROLE_PERMISSIONS } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { prisma } from "@/lib/server/prisma";

vi.mock("@/lib/server/prisma", () => ({ prisma: { role: { findUnique: vi.fn() } } }));

const { admin, manager, standard, viewer } = ROLE_PERMISSIONS;

describe("canManage", () => {
  it("lets a manager handle people with the same access or less", () => {
    expect(canManage(manager, viewer)).toBe(true);
    expect(canManage(manager, standard)).toBe(true);
    expect(canManage(manager, manager)).toBe(true);
  });

  it("keeps a manager away from admins and from permissions they lack", () => {
    expect(canManage(manager, admin)).toBe(false);
    expect(canManage(manager, ["invoice:read"])).toBe(false);
  });

  it("puts nothing above someone who decides what roles allow", () => {
    expect(canManage(admin, [...admin, "invoice:read"])).toBe(true);
  });
});

describe("getPermissionsForRoleAsync", () => {
  beforeEach(() => {
    vi.mocked(prisma.role.findUnique).mockReset();
  });

  it("reads the role from the database", async () => {
    vi.mocked(prisma.role.findUnique).mockResolvedValue({
      permissions: [{ permission: { key: "app:dashboard" } }],
    } as never);
    expect(await getPermissionsForRoleAsync("sales")).toEqual(["app:dashboard"]);
  });

  it("allows nothing for a built-in role that was emptied or is missing", async () => {
    vi.mocked(prisma.role.findUnique).mockResolvedValueOnce({ permissions: [] } as never);
    expect(await getPermissionsForRoleAsync("admin")).toEqual([]);
    vi.mocked(prisma.role.findUnique).mockResolvedValueOnce(null);
    expect(await getPermissionsForRoleAsync("manager")).toEqual([]);
  });

  it("does not guess when the database fails", async () => {
    vi.mocked(prisma.role.findUnique).mockRejectedValue(new Error("down"));
    await expect(getPermissionsForRoleAsync("viewer")).rejects.toThrow("down");
  });
});
