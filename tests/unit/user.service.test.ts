import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  listUserPage,
  addUser,
  updateUserRole,
  deleteUser,
} from "@/lib/server/services/user.service";
import { prisma } from "@/lib/server/prisma";

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    user: {
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    account: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe("user.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("listUserPage", () => {
    it("searches name and email, filters, and keeps a fixed order between pages", async () => {
      vi.mocked(prisma.user.findMany).mockResolvedValue([]);
      vi.mocked(prisma.user.count).mockResolvedValue(0);
      const page = { skip: 20, take: 20, sort: "role", order: "asc" } as const;
      expect(await listUserPage({ ...page, search: "ana", verified: false })).toEqual({ items: [], total: 0 });
      const query = vi.mocked(prisma.user.findMany).mock.calls[0][0]!;
      expect(query).toMatchObject({ skip: 20, take: 20, orderBy: [{ role: "asc" }, { id: "asc" }] });
      expect(query.where).toMatchObject({ emailVerified: false, OR: [{ name: { contains: "ana" } }, { email: { contains: "ana" } }] });
      expect(JSON.stringify(query.select)).not.toMatch(/account|password|session/);
    });
  });

  describe("addUser", () => {
    it("creates a user without a password", async () => {
      vi.mocked(prisma.user.create).mockResolvedValue({} as never);

      await addUser({
        email: "new@example.com",
        role: "standard",
      });

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: "new@example.com",
            role: "standard",
            name: "new",
          }),
        }),
      );
      const call = vi.mocked(prisma.user.create).mock.calls[0]?.[0];
      expect(call?.data.id).toBeDefined();
      expect(call?.data).not.toHaveProperty("accounts");
    });
  });

  describe("updateUserRole", () => {
    it("updates role by user id", async () => {
      vi.mocked(prisma.user.update).mockResolvedValue({} as never);

      await updateUserRole("user-cuid", "admin");

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: "user-cuid" },
        data: { role: "admin" },
      });
    });
  });

  describe("deleteUser", () => {
    it("deletes user by id", async () => {
      vi.mocked(prisma.user.delete).mockResolvedValue({} as never);

      await deleteUser("user-cuid");

      expect(prisma.user.delete).toHaveBeenCalledWith({
        where: { id: "user-cuid" },
      });
    });
  });
});
