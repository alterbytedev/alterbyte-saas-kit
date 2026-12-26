import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, guard } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    siteConfig: { findFirst: vi.fn() },
    payment: { findFirst: vi.fn() },
    tenant: { create: vi.fn(), findUnique: vi.fn(), delete: vi.fn(), deleteMany: vi.fn(), update: vi.fn() },
    tenantMember: {
      findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), groupBy: vi.fn(),
      create: vi.fn(), update: vi.fn(), delete: vi.fn(), deleteMany: vi.fn(), count: vi.fn(),
    },
    tenantInvite: { findFirst: vi.fn(), findMany: vi.fn(), upsert: vi.fn(), delete: vi.fn(), deleteMany: vi.fn() },
  },
  guard: { permissions: vi.fn() },
}));
const me = { id: "me", email: "Me@example.com", superAdmin: false, emailVerified: true, sessionId: "s" };

vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/server/auth", () => ({ requireVerifiedAuth: async () => me }));
vi.mock("@/lib/server/action-helpers", async (original) => ({
  ...(await original<object>()),
  withActionPermission: async (permissions: string[], run: (user: typeof me) => unknown) => {
    guard.permissions(permissions);
    return run(me);
  },
}));
const { sendTenantInviteEmail, logActivity } = vi.hoisted(() => ({ sendTenantInviteEmail: vi.fn(), logActivity: vi.fn() }));
vi.mock("@/lib/server/services/activity.service", () => ({ logActivity }));
vi.mock("@/lib/server/email", () => ({ sendTenantInviteEmail }));
const told = vi.hoisted(() => ({ notify: vi.fn(), notifyAddress: vi.fn(), notifyManagers: vi.fn(), removeNotifications: vi.fn() }));
vi.mock("@/lib/server/services/notification.service", () => told);
vi.mock("@/lib/server/rate-limit", () => ({ checkRateLimit: async () => ({ allowed: true }) }));

import { Prisma } from "@/generated/prisma";
import * as actions from "@/lib/server/tenant-actions";
import * as service from "@/lib/server/services/tenant.service";
import { findTenant, getActiveTenant } from "@/lib/server/tenant";
import { getRank, getRolesBelow, RANKS } from "@/lib/rbac";

const duplicate = () => new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "7" });
/** Answers for me as someone with this role in Acme, and for others with the second role. */
const inside = (role: string, others = "operator", superAdmin = false) =>
  db.tenantMember.findUnique.mockImplementation(async ({ where }) =>
    where.userId
      ? { role, tenant: { id: "c", name: "Acme" }, user: { superAdmin: false } }
      : where.tenantId_userId.userId === "me"
        ? { role, user: { email: me.email, superAdmin: false } }
        : { role: others, user: { email: "ana@example.com", superAdmin } }
  );
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([name, value]) => data.set(name, value));
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  me.superAdmin = false;
  db.siteConfig.findFirst.mockResolvedValue({ multiTenant: true });
  db.$transaction.mockImplementation((run: (tx: typeof db) => unknown) => run(db));
  inside("operator");
  db.tenantInvite.upsert.mockResolvedValue({ id: "i" });
});

describe("changes that others make", () => {
  beforeEach(() => {
    inside("admin");
    db.tenantMember.count.mockResolvedValue(1);
  });

  it("are told to that person", async () => {
    await actions.changeMemberRole("ana", form({ role: "viewer" }));
    expect(told.notify).toHaveBeenCalledWith(["ana"], expect.objectContaining({ title: "You are now Viewer in Acme", tenantId: "c" }));
  });

  it("reach someone who is removed, who is not in the tenant any more", async () => {
    await actions.removeMember("ana");
    const [people, notification] = told.notify.mock.calls[0];
    expect(people).toEqual(["ana"]);
    expect(notification.title).toBe("You were removed from Acme");
    expect(notification).not.toHaveProperty("tenantId");
  });

  it("are not told when they were refused", async () => {
    expect(await actions.changeMemberRole("ana", form({ role: "admin" }))).toHaveProperty("error");
    expect(told.notify).not.toHaveBeenCalled();
  });
});

describe("the tenant of a person", () => {
  it("is the one they are in, looked up by who they are and nothing else", async () => {
    expect(await getActiveTenant(me)).toEqual({ id: "c", name: "Acme", role: "operator", rank: "operator" });
    expect(db.tenantMember.findUnique.mock.calls[0][0].where).toEqual({ userId: "me" });
  });

  it("is missing until they join one, and only a super admin makes one", async () => {
    db.tenantMember.findUnique.mockResolvedValue(null);
    expect(await findTenant("me")).toBeNull();
    await expect(getActiveTenant(me)).rejects.toThrow("not in a tenant");
    db.tenant.create.mockResolvedValue({ id: "new", invites: [{ id: "i" }] });
    expect(await actions.createTenant(form({ name: "Acme", email: "Ana@example.com" }))).toEqual({ success: true });
    // The guard refuses everyone but a super admin, and the maker is not a member.
    expect(guard.permissions).toHaveBeenLastCalledWith(["platform:tenants"]);
    const { data } = db.tenant.create.mock.calls[0][0];
    expect(data).toEqual({ name: "Acme", invites: { create: { email: "ana@example.com", role: "admin", expiresAt: expect.any(Date) } } });
    expect(sendTenantInviteEmail).toHaveBeenCalledWith("ana@example.com", "Acme", me.email);
  });
});

describe("what a role allows", () => {
  it("asks for the permission that the Roles page shows", async () => {
    inside("admin");
    await actions.inviteMember(form({ email: "a@b.co", role: "operator" }));
    await actions.renameTenant(form({ name: "Mine" }));
    await actions.removeMember("other");
    await actions.withdrawInvite("i");
    expect(guard.permissions.mock.calls).toEqual(Array(4).fill([["tenant:manage"]]));
  });

  it("an admin manages operators and viewers, and never makes, changes or removes an admin", async () => {
    const refused = { error: "You can only manage people and roles below your own." };
    inside("admin", "admin");
    expect(await actions.changeMemberRole("boss", form({ role: "viewer" }))).toEqual(refused);
    expect(await actions.removeMember("boss")).toEqual(refused);
    inside("admin", "operator");
    expect(await actions.changeMemberRole("ana", form({ role: "admin" }))).toEqual(refused);
    expect(await actions.changeMemberRole("me", form({ role: "viewer" }))).toEqual(refused);
    expect(await actions.inviteMember(form({ email: "a@b.co", role: "admin" }))).toMatchObject(refused);
    db.tenantInvite.findFirst.mockResolvedValue({ role: "admin" });
    expect(await actions.withdrawInvite("from-a-super-admin")).toEqual(refused);
    expect(db.tenantMember.update).not.toHaveBeenCalled();
    expect(db.tenantMember.deleteMany).not.toHaveBeenCalled();
    expect(db.tenantInvite.deleteMany).not.toHaveBeenCalled();
    expect(db.tenantInvite.upsert).not.toHaveBeenCalled();
  });

  it("nobody in a tenant manages a super admin who is in it", async () => {
    inside("admin", "viewer", true);
    expect(await actions.removeMember("super")).toHaveProperty("error");
    expect(await actions.changeMemberRole("super", form({ role: "operator" }))).toHaveProperty("error");
  });

  it("a super admin chooses the admins, without being in the tenant", async () => {
    db.tenantMember.count.mockResolvedValue(1);
    db.tenantMember.findUnique.mockImplementation(async ({ where }) => {
      if (where.tenantId_userId?.userId === "me") return null;
      return { role: "operator", tenant: { id: "c", name: "Acme" }, user: { email: "ana@example.com", superAdmin: false } };
    });
    me.superAdmin = true;
    expect(await actions.changeUserRole("ana", form({ role: "admin" }))).toEqual({ success: true });
    expect(guard.permissions).toHaveBeenLastCalledWith(["platform:users"]);
    expect(db.tenantMember.update.mock.calls[0][0].data).toEqual({ role: "admin" });
  });

  it("only super admins delete a tenant or invite an admin into another one", async () => {
    me.superAdmin = true;
    await actions.deleteTenant("c");
    db.tenant.findUnique.mockResolvedValue(null);
    expect(await actions.inviteTenantAdmin("gone", form({ email: "a@b.co" }))).toEqual({ error: "Tenant not found." });
    db.tenant.findUnique.mockResolvedValue({ id: "other", name: "Other" });
    expect(await actions.inviteTenantAdmin("other", form({ email: "a@b.co" }))).toEqual({ success: true });
    expect(db.tenantInvite.upsert.mock.calls[0][0].create).toMatchObject({ tenantId: "other", role: "admin" });
    expect(guard.permissions.mock.calls).toEqual(Array(3).fill([["platform:tenants"]]));
  });

  it("a tenant with a running subscription stays, or it would go on being charged", async () => {
    db.payment.findFirst.mockResolvedValue({ id: "p1" });
    await expect(service.deleteTenant("c")).rejects.toThrow("subscription");
    expect(db.tenant.deleteMany).not.toHaveBeenCalled();
    db.payment.findFirst.mockResolvedValue(null);
  });

  it("everyone manages only who is below them", () => {
    expect(RANKS.map(getRolesBelow)).toEqual([["admin", "operator", "viewer"], ["operator", "viewer"], ["viewer"], []]);
    expect(getRank({ superAdmin: true, role: "viewer" })).toBe("super-admin");
  });
});

describe("members", () => {
  it("the last admin cannot leave or step down", async () => {
    inside("admin", "admin");
    db.tenantMember.count.mockResolvedValue(0);
    await expect(service.removeMember("c", me, "me")).rejects.toThrow("must be an admin");
    await expect(service.changeMemberRole("c", { id: "s", superAdmin: true }, "boss", "operator")).rejects.toThrow("must be an admin");
  });

  it("an account that goes leaves an empty tenant as it is, but never a team without admin", async () => {
    db.tenantMember.findUnique.mockResolvedValue({ tenantId: "c" });
    db.tenantMember.groupBy.mockResolvedValueOnce([]);
    await expect(service.leaveBeforeDeletion(db as never, "me")).resolves.toBeUndefined();
    db.tenantMember.groupBy.mockResolvedValueOnce([{ role: "operator" }]);
    await expect(service.leaveBeforeDeletion(db as never, "me")).rejects.toThrow("only admin");
    expect(db.tenant.delete).not.toHaveBeenCalled();
  });
});

describe("invitations", () => {
  it("are found by id and by the email of the session, and only before they expire", async () => {
    db.tenantInvite.findFirst.mockResolvedValue(null);
    expect(await actions.acceptInvite("i")).toEqual({ error: "This invitation has expired or was withdrawn." });
    expect(db.tenantInvite.findFirst.mock.calls[0][0].where).toEqual({
      id: "i", email: "me@example.com", expiresAt: { gt: expect.any(Date) },
    });
  });

  it("are refused for someone who is in a tenant", async () => {
    db.tenantInvite.findFirst.mockResolvedValue({ tenantId: "c", role: "operator" });
    db.tenantMember.create.mockRejectedValue(duplicate());
    expect(await actions.acceptInvite("i")).toEqual({ error: expect.stringContaining("Leave it first") });
  });

  it("are written in the activity log by the person who did it", async () => {
    inside("admin");
    await actions.inviteMember(form({ email: "A@b.co", role: "operator" }));
    expect(logActivity).toHaveBeenCalledWith(
      { tenant: expect.objectContaining({ id: "c" }), user: me },
      "member.invited",
      "invited a@b.co as Operator"
    );
  });

  it("are told to the person, and answers to the admins", async () => {
    inside("admin");
    await actions.inviteMember(form({ email: "A@b.co", role: "operator" }));
    expect(told.notifyAddress).toHaveBeenCalledWith("a@b.co", expect.objectContaining({ title: "You are invited to Acme", href: "/dashboard?invite=i" }));
    told.removeNotifications.mockClear();

    db.tenantInvite.findFirst.mockResolvedValue({ tenantId: "c", role: "operator", tenant: { id: "c", name: "Acme" } });
    await actions.acceptInvite("i");
    expect(told.notifyManagers).toHaveBeenCalledWith("c", "me", expect.objectContaining({ title: "Me@example.com joined Acme" }));
    // The question is answered.
    expect(told.removeNotifications).toHaveBeenCalledWith("/dashboard?invite=i");
  });

  it("of someone else cannot be declined, and stays in their bell", async () => {
    db.tenantInvite.deleteMany.mockResolvedValue({ count: 0 });
    await actions.declineInvite("i");
    expect(told.removeNotifications).not.toHaveBeenCalled();
    db.tenantInvite.deleteMany.mockResolvedValue({ count: 1 });
    await actions.declineInvite("i");
    expect(told.removeNotifications).toHaveBeenCalledWith("/dashboard?invite=i");
  });

  it("refuse a role that does not exist, and send one email", async () => {
    inside("admin");
    expect(await actions.inviteMember(form({ email: "a@b.co", role: "owner" }))).toMatchObject({ fieldErrors: { role: "Choose a role" } });
    expect(await actions.inviteMember(form({ email: "A@b.co", role: "operator" }))).toEqual({ success: true });
    expect(sendTenantInviteEmail.mock.calls).toEqual([["a@b.co", "Acme", me.email]]);
  });
});
