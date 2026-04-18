import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getRolesWithCounts,
  getRoleById,
  createRoleInDb,
  updateRoleInDb,
  deleteRoleInDb,
} from "@/lib/server/services/role.service";
import { prisma } from "@/lib/server/prisma";

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    role: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    permission: {
      findMany: vi.fn(),
    },
    rolePermission: {
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

describe("role.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getRolesWithCounts", () => {
    it("maps DB rows to RoleSummary shape", async () => {
      vi.mocked(prisma.role.findMany).mockResolvedValue([
        {
          id: "r1",
          name: "admin",
          label: "Administrator",
          isSystem: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          permissions: [
            { permission: { key: "app:dashboard" } },
            { permission: { key: "admin:users" } },
          ],
          _count: { users: 3 },
        },
      ] as never);

      const result = await getRolesWithCounts();

      expect(prisma.role.findMany).toHaveBeenCalledWith({
        orderBy: { name: "asc" },
        include: {
          permissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
      });
      expect(result).toEqual([
        {
          id: "r1",
          name: "admin",
          label: "Administrator",
          isSystem: true,
          permissions: ["app:dashboard", "admin:users"],
          userCount: 3,
        },
      ]);
    });

    it("returns empty array when no roles exist", async () => {
      vi.mocked(prisma.role.findMany).mockResolvedValue([]);
      const result = await getRolesWithCounts();
      expect(result).toEqual([]);
    });
  });

  describe("getRoleById", () => {
    it("returns role when found", async () => {
      const role = { id: "r1", name: "admin", label: "Administrator", isSystem: true };
      vi.mocked(prisma.role.findUnique).mockResolvedValue(role as never);

      const result = await getRoleById("r1");

      expect(prisma.role.findUnique).toHaveBeenCalledWith({ where: { id: "r1" } });
      expect(result).toEqual(role);
    });

    it("returns null when role not found", async () => {
      vi.mocked(prisma.role.findUnique).mockResolvedValue(null);
      const result = await getRoleById("nonexistent");
      expect(result).toBeNull();
    });
  });

  describe("createRoleInDb", () => {
    it("looks up permissions by key and creates role with relations", async () => {
      const perms = [
        { id: "p1", key: "app:dashboard" },
        { id: "p2", key: "app:account" },
      ];
      vi.mocked(prisma.permission.findMany).mockResolvedValue(perms as never);
      vi.mocked(prisma.role.create).mockResolvedValue({} as never);

      await createRoleInDb({
        name: "billing",
        label: "Billing Manager",
        permissionKeys: ["app:dashboard", "app:account"],
      });

      expect(prisma.permission.findMany).toHaveBeenCalledWith({
        where: { key: { in: ["app:dashboard", "app:account"] } },
      });
      expect(prisma.role.create).toHaveBeenCalledWith({
        data: {
          name: "billing",
          label: "Billing Manager",
          isSystem: false,
          permissions: {
            create: [{ permissionId: "p1" }, { permissionId: "p2" }],
          },
        },
      });
    });

    it("creates role with no permissions when permissionKeys is empty", async () => {
      vi.mocked(prisma.permission.findMany).mockResolvedValue([]);
      vi.mocked(prisma.role.create).mockResolvedValue({} as never);

      await createRoleInDb({ name: "empty", label: "Empty Role", permissionKeys: [] });

      expect(prisma.role.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ permissions: { create: [] } }),
      });
    });
  });

  describe("updateRoleInDb", () => {
    it("runs update, deleteMany, and createMany in a transaction", async () => {
      const perms = [{ id: "p1", key: "admin:users" }];
      vi.mocked(prisma.permission.findMany).mockResolvedValue(perms as never);
      vi.mocked(prisma.$transaction).mockResolvedValue([]);

      await updateRoleInDb("r1", "New Label", ["admin:users"]);

      expect(prisma.permission.findMany).toHaveBeenCalledWith({
        where: { key: { in: ["admin:users"] } },
      });
      expect(prisma.$transaction).toHaveBeenCalledWith([
        prisma.role.update({ where: { id: "r1" }, data: { label: "New Label" } }),
        prisma.rolePermission.deleteMany({ where: { roleId: "r1" } }),
        prisma.rolePermission.createMany({
          data: [{ roleId: "r1", permissionId: "p1" }],
        }),
      ]);
    });

    it("clears all permissions when permissionKeys is empty", async () => {
      vi.mocked(prisma.permission.findMany).mockResolvedValue([]);
      vi.mocked(prisma.$transaction).mockResolvedValue([]);

      await updateRoleInDb("r1", "Viewer", []);

      expect(prisma.$transaction).toHaveBeenCalledWith([
        prisma.role.update({ where: { id: "r1" }, data: { label: "Viewer" } }),
        prisma.rolePermission.deleteMany({ where: { roleId: "r1" } }),
        prisma.rolePermission.createMany({ data: [] }),
      ]);
    });
  });

  describe("deleteRoleInDb", () => {
    it("deletes role by id", async () => {
      vi.mocked(prisma.role.delete).mockResolvedValue({} as never);

      await deleteRoleInDb("r1");

      expect(prisma.role.delete).toHaveBeenCalledWith({ where: { id: "r1" } });
    });
  });
});
