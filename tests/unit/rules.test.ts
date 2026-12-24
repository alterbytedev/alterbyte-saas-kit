import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, tx } = vi.hoisted(() => {
  const tx = {
    user: { count: vi.fn(), update: vi.fn(), delete: vi.fn() },
    tenantMember: { findUnique: vi.fn(), findMany: vi.fn(), delete: vi.fn() },
  };
  return { tx, prisma: { $transaction: vi.fn() } };
});
vi.mock("@/lib/server/prisma", () => ({ prisma }));
vi.mock("@/lib/server/auth", () => ({}));

import { showRules } from "@/lib/server/action-helpers";
import { changeWithRules, RuleError } from "@/lib/server/rules";
import { deleteUser, setSuperAdmin } from "@/lib/server/services/user.service";

beforeEach(() => {
  vi.resetAllMocks();
  prisma.$transaction.mockImplementation((run: (client: typeof tx) => unknown) => run(tx));
});

const superAdmins = (before: number, after: number) =>
  tx.user.count.mockResolvedValueOnce(before).mockResolvedValueOnce(after);

describe("the last super admin", () => {
  it("cannot be taken away, by changing or by deleting", async () => {
    superAdmins(1, 0);
    await expect(setSuperAdmin("u", false)).rejects.toThrow(RuleError);
    superAdmins(1, 0);
    await expect(deleteUser("u")).rejects.toThrow("needs a super admin");
    // Someone who cannot sign in yet does not count.
    expect(tx.user.count).toHaveBeenCalledWith({ where: { superAdmin: true, emailVerified: true } });
  });

  it("is no reason to refuse other changes", async () => {
    superAdmins(2, 1);
    await setSuperAdmin("u", false);
    expect(tx.user.update).toHaveBeenCalledWith({ where: { id: "u" }, data: { superAdmin: false } });
    superAdmins(1, 1);
    await deleteUser("u");
    expect(tx.user.delete).toHaveBeenCalledWith({ where: { id: "u" } });
  });
});

describe("changeWithRules", () => {
  it("is serializable, and asks to try again when two people change the same", async () => {
    await expect(changeWithRules(async () => "done")).resolves.toBe("done");
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
    prisma.$transaction.mockRejectedValueOnce(new Error("TransactionWriteConflict"));
    await expect(changeWithRules(async () => "done")).rejects.toThrow("Try again");
  });
});

describe("showRules", () => {
  it("answers with the message of a rule, and lets every other error through", async () => {
    expect(await showRules(async () => undefined)).toEqual({ success: true });
    expect(await showRules(async () => { throw new RuleError("No."); })).toEqual({ error: "No." });
    await expect(showRules(async () => { throw new Error("down"); })).rejects.toThrow("down");
  });
});
