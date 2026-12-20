import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROLE_PERMISSIONS, type Role } from "@/lib/rbac";
import { prisma } from "@/lib/server/prisma";
import {
  AccessError,
  assertCanGive,
  assertCanManageUser,
  changeAccess,
} from "@/lib/server/services/access.service";

const tx = vi.hoisted(() => ({
  user: { count: vi.fn(), findUnique: vi.fn() },
  role: { findUnique: vi.fn() },
}));
vi.mock("@/lib/server/prisma", () => ({
  prisma: { $transaction: vi.fn((run: (client: typeof tx) => unknown) => run(tx)) },
}));

const db = tx as never;

beforeEach(() => {
  vi.clearAllMocks();
  tx.role.findUnique.mockImplementation(async ({ where }: { where: { name: Role } }) => {
    const keys = ROLE_PERMISSIONS[where.name];
    return keys ? { permissions: keys.map((key) => ({ permission: { key } })) } : null;
  });
});

describe("giving roles and changing people", () => {
  it("refuses a manager who gives out the admin role", async () => {
    await expect(assertCanGive(db, { role: "manager" }, "admin")).rejects.toThrow(AccessError);
    await expect(assertCanGive(db, { role: "manager" }, "standard")).resolves.toBeUndefined();
    await expect(assertCanGive(db, { role: "admin" }, "admin")).resolves.toBeUndefined();
  });

  it("refuses a manager who changes an admin", async () => {
    tx.user.findUnique.mockResolvedValue({ role: "admin" });
    await expect(assertCanManageUser(db, { role: "manager" }, "u1")).rejects.toThrow(AccessError);
    await expect(assertCanManageUser(db, { role: "admin" }, "u1")).resolves.toBeUndefined();
  });

  it("says when the person or the role does not exist", async () => {
    tx.user.findUnique.mockResolvedValue(null);
    await expect(assertCanManageUser(db, { role: "admin" }, "gone")).rejects.toThrow("User not found");
    await expect(assertCanGive(db, { role: "admin" }, "gone")).rejects.toThrow("Role not found");
  });
});

describe("changeAccess", () => {
  const admins = (before: number, after: number) =>
    tx.user.count.mockResolvedValueOnce(before).mockResolvedValueOnce(after);

  it("undoes a change that leaves nobody in charge", async () => {
    admins(1, 0);
    await expect(changeAccess(async () => "done")).rejects.toThrow(AccessError);
  });

  it("allows other changes, in a serializable transaction", async () => {
    admins(2, 1);
    await expect(changeAccess(async () => "done")).resolves.toBe("done");
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: "Serializable",
    });
  });

  it("asks to try again when two people change access at once", async () => {
    vi.mocked(prisma.$transaction).mockRejectedValueOnce(new Error("TransactionWriteConflict"));
    await expect(changeAccess(async () => "done")).rejects.toThrow("Try again");
  });
});
