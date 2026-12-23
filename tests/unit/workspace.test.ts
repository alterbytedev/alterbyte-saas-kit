import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, cookie, guard } = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
    workspace: { create: vi.fn(), delete: vi.fn(), deleteMany: vi.fn(), update: vi.fn() },
    workspaceMember: {
      findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(),
      create: vi.fn(), update: vi.fn(), deleteMany: vi.fn(), count: vi.fn(),
    },
    workspaceInvite: { findFirst: vi.fn(), findMany: vi.fn(), upsert: vi.fn(), delete: vi.fn(), deleteMany: vi.fn() },
  },
  cookie: { value: undefined as string | undefined, set: vi.fn() },
  guard: { permissions: vi.fn() },
}));
const me = { id: "me", email: "Me@example.com", role: "standard", emailVerified: true, sessionId: "s" };

vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined), set: cookie.set }),
}));
vi.mock("@/lib/server/auth", () => ({ requireVerifiedAuth: async () => me }));
vi.mock("@/lib/server/action-helpers", () => ({
  withActionPermission: async (permissions: string[], run: (user: typeof me) => unknown) => {
    guard.permissions(permissions);
    return run(me);
  },
}));
const { sendWorkspaceInviteEmail, logActivity } = vi.hoisted(() => ({ sendWorkspaceInviteEmail: vi.fn(), logActivity: vi.fn() }));
vi.mock("@/lib/server/services/activity.service", () => ({ logActivity }));
vi.mock("@/lib/server/email", () => ({ sendWorkspaceInviteEmail }));
const told = vi.hoisted(() => ({ notify: vi.fn(), notifyAddress: vi.fn(), notifyManagers: vi.fn(), removeNotifications: vi.fn() }));
vi.mock("@/lib/server/services/notification.service", () => told);
vi.mock("@/lib/server/rate-limit", () => ({ checkRateLimit: async () => ({ allowed: true }) }));

import { Prisma } from "@/generated/prisma";
import * as actions from "@/lib/server/workspace-actions";
import * as service from "@/lib/server/services/workspace.service";
import { getActiveWorkspace } from "@/lib/server/workspace";
import { canRemoveMember } from "@/lib/workspace-roles";

const duplicate = () => new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "7" });
const personal = { role: "owner", workspace: { id: "p", name: "Personal", kind: "personal" } };
const company = (role: string) => ({ role, workspace: { id: "c", name: "Acme", kind: "company" } });
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([name, value]) => data.set(name, value));
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  cookie.value = undefined;
  db.$transaction.mockImplementation((run: (tx: typeof db) => unknown) => run(db));
  db.workspaceMember.findMany.mockResolvedValue([company("member"), personal]);
  db.workspace.create.mockResolvedValue({ id: "new" });
  db.workspaceInvite.upsert.mockResolvedValue({ id: "i" });
});

describe("changes that others make", () => {
  beforeEach(() => {
    cookie.value = "c";
    db.workspaceMember.findMany.mockResolvedValue([personal, company("owner")]);
    db.workspaceMember.findUnique.mockImplementation(async ({ where }) => ({
      role: where.workspaceId_userId.userId === "me" ? "owner" : "member",
      user: { email: "ana@example.com" },
    }));
    db.workspaceMember.count.mockResolvedValue(1);
  });

  it("are told to that person, not to the one who did it", async () => {
    await actions.changeMemberRole("ana", form({ role: "admin" }));
    expect(told.notify).toHaveBeenCalledWith(["ana"], expect.objectContaining({ title: "You are now Admin in Acme", workspaceId: "c" }));
    told.notify.mockClear();
    await actions.changeMemberRole("me", form({ role: "admin" }));
    expect(told.notify).not.toHaveBeenCalled();
  });

  it("reach someone who is removed, who is not in the workspace any more", async () => {
    await actions.removeMember("ana");
    const [people, notification] = told.notify.mock.calls[0];
    expect(people).toEqual(["ana"]);
    expect(notification.title).toBe("You were removed from Acme");
    expect(notification).not.toHaveProperty("workspaceId");
  });

  it("are not told when they were refused", async () => {
    db.workspaceMember.count.mockResolvedValue(0);
    expect(await actions.changeMemberRole("ana", form({ role: "member" }))).toHaveProperty("error");
    expect(told.notify).not.toHaveBeenCalled();
  });
});

describe("active workspace", () => {
  it("is the chosen one, and the company without a choice", async () => {
    expect((await getActiveWorkspace(me)).id).toBe("c");
    cookie.value = "p";
    expect((await getActiveWorkspace(me)).id).toBe("p");
  });

  it("is the personal one without a company", async () => {
    db.workspaceMember.findMany.mockResolvedValue([personal]);
    expect((await getActiveWorkspace(me)).id).toBe("p");
  });

  it("is never a workspace the person is not in", async () => {
    cookie.value = "someone-elses";
    expect((await getActiveWorkspace(me)).id).toBe("c");
    expect(await actions.switchWorkspace("someone-elses")).toEqual({ error: "You are not in this workspace." });
    expect(cookie.set).not.toHaveBeenCalled();
  });

  it("makes a missing personal workspace, also when two requests do", async () => {
    db.workspaceMember.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([personal]);
    db.workspace.create.mockRejectedValue(duplicate());
    expect((await service.listWorkspaces("me"))[0].id).toBe("p");
  });
});

describe("what a role in the workspace allows", () => {
  const refused = { error: "Your role in this workspace does not allow this." };

  it("members cannot invite, rename, remove or delete", async () => {
    cookie.value = "c";
    expect(await actions.inviteMember(form({ email: "a@b.co", role: "member" }))).toEqual(refused);
    expect(await actions.renameCompany(form({ name: "Mine" }))).toEqual(refused);
    expect(await actions.removeMember("other")).toEqual(refused);
    expect(await actions.withdrawInvite("i")).toEqual(refused);
    expect(await actions.deleteCompany()).toEqual(refused);
  });

  it("admins cannot change roles or delete", async () => {
    cookie.value = "c";
    db.workspaceMember.findMany.mockResolvedValue([personal, company("admin")]);
    expect(await actions.changeMemberRole("me", form({ role: "owner" }))).toEqual(refused);
    expect(await actions.deleteCompany()).toEqual(refused);
    expect(guard.permissions).toHaveBeenCalledWith(["workspace:manage"]);
  });

  it("nobody manages a personal workspace", async () => {
    cookie.value = "p";
    expect(await actions.deleteCompany()).toEqual({ error: "Switch to the company workspace first." });
  });

  it("admins remove members only, owners everyone", () => {
    expect(canRemoveMember("admin", "member")).toBe(true);
    expect(canRemoveMember("admin", "admin")).toBe(false);
    expect(canRemoveMember("admin", "owner")).toBe(false);
    expect(canRemoveMember("owner", "owner")).toBe(true);
    expect(canRemoveMember("member", "member")).toBe(false);
  });
});

describe("members", () => {
  it("the last owner cannot leave or step down", async () => {
    db.workspaceMember.findUnique.mockResolvedValue({ role: "owner" });
    db.workspaceMember.count.mockResolvedValue(0);
    await expect(service.removeMember("c", "me", "me")).rejects.toThrow("needs an owner");
    await expect(service.changeMemberRole("c", "me", "member")).rejects.toThrow("needs an owner");
  });

  it("an admin cannot remove an owner by calling the action", async () => {
    db.workspaceMember.findUnique.mockImplementation(async ({ where }) => ({
      role: where.workspaceId_userId.userId === "boss" ? "owner" : "admin",
    }));
    await expect(service.removeMember("c", "me", "boss")).rejects.toThrow("Only an owner");
    expect(db.workspaceMember.deleteMany).not.toHaveBeenCalled();
  });

  it("an account goes with its own workspaces, but not when a team would have no owner", async () => {
    db.workspaceMember.findMany
      .mockResolvedValueOnce([{ workspaceId: "p" }, { workspaceId: "c" }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ role: "member" }]);
    await expect(service.leaveAllWorkspaces(db as never, "me")).rejects.toThrow("only owner");
    expect(db.workspace.delete).toHaveBeenCalledWith({ where: { id: "p" } });
  });
});

describe("invitations", () => {
  it("are found by id and by the email of the session, and only before they expire", async () => {
    db.workspaceInvite.findFirst.mockResolvedValue(null);
    expect(await actions.acceptInvite("i")).toEqual({ error: "This invitation has expired or was withdrawn." });
    expect(db.workspaceInvite.findFirst.mock.calls[0][0].where).toEqual({
      id: "i", email: "me@example.com", expiresAt: { gt: expect.any(Date) },
    });
  });

  it("are refused for someone who is in a company", async () => {
    db.workspaceInvite.findFirst.mockResolvedValue({ workspaceId: "c", role: "member" });
    db.workspaceMember.create.mockRejectedValue(duplicate());
    expect(await actions.acceptInvite("i")).toEqual({ error: expect.stringContaining("Leave it first") });
    db.workspace.create.mockRejectedValue(duplicate());
    expect(await actions.createCompany(form({ name: "Second" }))).toEqual({ error: expect.stringContaining("Leave it first") });
  });

  it("are written in the activity log by the person who did it", async () => {
    cookie.value = "c";
    db.workspaceMember.findMany.mockResolvedValue([personal, company("admin")]);
    await actions.inviteMember(form({ email: "A@b.co", role: "member" }));
    expect(logActivity).toHaveBeenCalledWith(
      { workspace: expect.objectContaining({ id: "c", kind: "company" }), user: me },
      "member.invited",
      "invited a@b.co as Member"
    );
  });

  it("are told to the person, and answers to owners and admins", async () => {
    cookie.value = "c";
    db.workspaceMember.findMany.mockResolvedValue([personal, company("owner")]);
    await actions.inviteMember(form({ email: "A@b.co", role: "member" }));
    expect(told.notifyAddress).toHaveBeenCalledWith("a@b.co", expect.objectContaining({ title: "You are invited to Acme", href: "/dashboard?invite=i" }));
    told.removeNotifications.mockClear();

    db.workspaceInvite.findFirst.mockResolvedValue({ id: "i", workspaceId: "c", role: "member" });
    await actions.acceptInvite("i");
    expect(told.notifyManagers).toHaveBeenCalledWith("c", "me", expect.objectContaining({ title: "Me@example.com joined Acme" }));
    // The question is answered.
    expect(told.removeNotifications).toHaveBeenCalledWith("/dashboard?invite=i");
  });

  it("of someone else cannot be declined, and stays in their bell", async () => {
    db.workspaceInvite.deleteMany.mockResolvedValue({ count: 0 });
    await actions.declineInvite("i");
    expect(told.removeNotifications).not.toHaveBeenCalled();
    db.workspaceInvite.deleteMany.mockResolvedValue({ count: 1 });
    await actions.declineInvite("i");
    expect(told.removeNotifications).toHaveBeenCalledWith("/dashboard?invite=i");
  });

  it("cannot make someone owner, and send one email", async () => {
    cookie.value = "c";
    db.workspaceMember.findMany.mockResolvedValue([personal, company("admin")]);
    expect(await actions.inviteMember(form({ email: "a@b.co", role: "owner" }))).toMatchObject({ fieldErrors: { role: "Choose a role" } });
    expect(await actions.inviteMember(form({ email: "A@b.co", role: "member" }))).toEqual({ success: true });
    expect(sendWorkspaceInviteEmail.mock.calls).toEqual([["a@b.co", "Acme", me.email]]);
  });
});
