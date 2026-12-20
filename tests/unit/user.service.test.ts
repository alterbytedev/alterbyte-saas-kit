import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getUsers,
  addUser,
  updateUserRole,
  updateUserPassword,
  deleteUser,
} from "@/lib/server/services/user.service";
import { prisma } from "@/lib/server/prisma";

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    user: {
      findMany: vi.fn(),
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

  describe("getUsers", () => {
    it("returns users ordered by email ascending", async () => {
      const rows = [
        { id: "u1", email: "a@example.com", role: "standard" },
        { id: "u2", email: "b@example.com", role: "admin" },
      ];
      vi.mocked(prisma.user.findMany).mockResolvedValue(
        rows as Awaited<ReturnType<typeof prisma.user.findMany>>
      );

      const result = await getUsers();

      expect(prisma.user.findMany).toHaveBeenCalledWith({
        orderBy: { email: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          emailVerified: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      expect(result).toEqual(rows);
    });
  });

  describe("addUser", () => {
    it("creates a user with credential account password", async () => {
      vi.mocked(prisma.user.create).mockResolvedValue({} as never);

      await addUser({
        email: "new@example.com",
        role: "standard",
        passwordHash: "argon2hash",
      });

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: "new@example.com",
            role: "standard",
            name: "new",
            accounts: {
              create: expect.objectContaining({
                providerId: "credential",
                password: "argon2hash",
              }),
            },
          }),
        }),
      );
      const call = vi.mocked(prisma.user.create).mock.calls[0]?.[0];
      expect(call?.data.id).toBeDefined();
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

  describe("updateUserPassword", () => {
    it("updates credential account when it exists", async () => {
      vi.mocked(prisma.account.findFirst).mockResolvedValue({
        id: "acc1",
      } as never);
      vi.mocked(prisma.account.update).mockResolvedValue({} as never);

      await updateUserPassword("u1", "newhash");

      expect(prisma.account.update).toHaveBeenCalledWith({
        where: { id: "acc1" },
        data: { password: "newhash" },
      });
      expect(prisma.account.create).not.toHaveBeenCalled();
    });

    it("creates credential account when none exists", async () => {
      vi.mocked(prisma.account.findFirst).mockResolvedValue(null);
      vi.mocked(prisma.account.create).mockResolvedValue({} as never);

      await updateUserPassword("user-no-cred", "newhash");

      expect(prisma.account.update).not.toHaveBeenCalled();
      expect(prisma.account.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          accountId: "user-no-cred",
          providerId: "credential",
          userId: "user-no-cred",
          password: "newhash",
        }),
      });
      const call = vi.mocked(prisma.account.create).mock.calls[0]?.[0];
      expect(call?.data.id).toBeDefined();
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
