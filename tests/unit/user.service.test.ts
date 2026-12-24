import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  listUserPage,
  addUser,
} from "@/lib/server/services/user.service";
import { prisma } from "@/lib/server/prisma";

vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    siteConfig: { findFirst: vi.fn() },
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
      const page = { skip: 20, take: 20, sort: "name", order: "asc" } as const;
      expect(await listUserPage({ ...page, search: "ana", verified: false })).toEqual({ items: [], total: 0 });
      const query = vi.mocked(prisma.user.findMany).mock.calls[0][0]!;
      expect(query).toMatchObject({ skip: 20, take: 20, orderBy: [{ name: "asc" }, { id: "asc" }] });
      expect(query.where).toMatchObject({ emailVerified: false, OR: [{ name: { contains: "ana" } }, { email: { contains: "ana" } }] });
      expect(JSON.stringify(query.select)).not.toMatch(/account|password|session/);
    });

    it("finds people by their role in a tenant, and people without one", async () => {
      const page = { skip: 0, take: 20, sort: "name", order: "asc" } as const;
      await listUserPage({ ...page, role: "viewer" });
      await listUserPage({ ...page, role: "none" });
      const wheres = vi.mocked(prisma.user.findMany).mock.calls.map(([query]) => query!.where!.membership);
      expect(wheres).toEqual([{ role: "viewer" }, null]);
    });
  });

  describe("addUser", () => {
    it("creates a user without a password", async () => {
      vi.mocked(prisma.$transaction).mockImplementation(((run: (tx: unknown) => unknown) => run(prisma)) as never);
      vi.mocked(prisma.user.create).mockResolvedValue({} as never);

      await addUser("new@example.com");

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: "new@example.com",
            name: "new",
          }),
        }),
      );
      const call = vi.mocked(prisma.user.create).mock.calls[0]?.[0];
      expect(call?.data.id).toBeDefined();
      expect(call?.data).not.toHaveProperty("accounts");
    });
  });
});
