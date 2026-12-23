// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma";

const { prisma } = vi.hoisted(() => ({
  prisma: {
    siteConfig: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    permission: { findMany: vi.fn() },
    role: { create: vi.fn(), findUnique: vi.fn(), delete: vi.fn() },
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/server/prisma", () => ({ prisma }));
vi.mock("@/lib/server/account-links", () => ({}));
vi.mock("@/lib/server/action-helpers", () => ({
  withActionPermission: (_permissions: string[], run: (user: object) => unknown) => run({ id: "admin" }),
}));

import { createRole, deleteRole, updateSiteConfig } from "@/lib/server/admin-actions";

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
    expect(await updateSiteConfig(form({ signupEnabled: "false", forgotPasswordEnabled: "true" }))).toEqual({ success: true });
    expect(prisma.siteConfig.update).toHaveBeenCalledWith({
      where: { id: "site" },
      data: { signupEnabled: false, forgotPasswordEnabled: true },
    });
  });

  it("get a message for a role key that was just taken", async () => {
    prisma.permission.findMany.mockResolvedValue([]);
    prisma.role.create.mockRejectedValue(refuse("P2002"));
    expect(await createRole(form({ name: "billing", label: "Billing" }))).toMatchObject({ fieldErrors: { name: expect.any(String) } });
  });

  it("cannot delete a role that someone just got", async () => {
    prisma.role.findUnique.mockResolvedValue({ id: "r", name: "billing", isSystem: false });
    prisma.role.delete.mockRejectedValue(refuse("P2003"));
    expect(await deleteRole("r")).toEqual({ error: expect.stringContaining("People have this role") });
  });
});
