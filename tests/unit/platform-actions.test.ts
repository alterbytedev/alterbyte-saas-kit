import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma";

const { prisma } = vi.hoisted(() => ({
  prisma: {
    siteConfig: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    user: { create: vi.fn() },
    roleAccess: { deleteMany: vi.fn(), createMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/server/prisma", () => ({ prisma }));
vi.mock("@/lib/server/account-links", () => ({}));
vi.mock("@/lib/server/email", () => ({ isEmailReady: true, sendInBackground: vi.fn() }));
vi.mock("@/lib/server/action-helpers", async (original) => ({
  ...(await original<object>()),
  withActionPermission: (_permissions: string[], run: (user: object) => unknown) => run({ id: "admin" }),
}));

import { addUser, deleteUser, setSuperAdmin, updateRoleLevels, updateSiteConfig } from "@/lib/server/platform-actions";

const refuse = (code: string) => new Prisma.PrismaClientKnownRequestError("no", { code, clientVersion: "7" });
const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};

beforeEach(() => vi.resetAllMocks());

// Both requests pass a check that is made first. Only the database can refuse the second.
describe("two admins at the same moment", () => {
  it("save the settings in the one row, also when another request just made it", async () => {
    prisma.siteConfig.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "site" });
    prisma.siteConfig.create.mockRejectedValue(refuse("P2002"));
    expect(await updateSiteConfig(form({ signupEnabled: "false", forgotPasswordEnabled: "true", newUserRole: "viewer", twoFactorEnabled: "false", passkeyEnabled: "false", paymentProvider: "none" }))).toEqual({ success: true });
    expect(prisma.siteConfig.update).toHaveBeenCalledWith({
      where: { id: "site" },
      data: { signupEnabled: false, forgotPasswordEnabled: true, newUserRole: "viewer", twoFactorEnabled: false, passkeyEnabled: false, paymentProvider: "none" },
    });
  });

  it("get a message for an email that was just taken", async () => {
    prisma.$transaction.mockImplementationOnce((run: (tx: typeof prisma) => unknown) => run(prisma));
    prisma.user.create.mockRejectedValue(refuse("P2002"));
    expect(await addUser(form({ email: "a@b.co" }))).toMatchObject({ fieldErrors: { email: expect.any(String) } });
  });
});

describe("a super admin", () => {
  it("cannot step down or remove themselves", async () => {
    expect(await setSuperAdmin("admin", false)).toHaveProperty("error");
    expect(await deleteUser("admin")).toHaveProperty("error");
  });

  it("saves only what differs from the defaults, and nothing that is not a permission", async () => {
    const data = new FormData();
    for (const level of ["app:dashboard=viewer", "tenant:manage=operator", "platform:users=viewer", "made:up=viewer"]) data.append("levels", level);
    expect(await updateRoleLevels(data)).toEqual({ success: true });
    expect(prisma.roleAccess.createMany).toHaveBeenCalledWith({ data: [{ permission: "tenant:manage", role: "operator" }] });

    data.append("levels", "tenant:manage=everyone");
    expect(await updateRoleLevels(data)).toHaveProperty("error");
  });
});
