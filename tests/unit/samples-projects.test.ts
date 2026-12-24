import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, user, permissions, declared, logActivity } = vi.hoisted(() => ({
  logActivity: vi.fn(),
  db: {
    project: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
    tenantMember: { findUnique: vi.fn() },
  },
  user: { id: "me" },
  permissions: vi.fn(),
  /** What each route asked for when it was set up, in the order of the imports. */
  declared: [] as string[][],
}));
const TENANT = "ws-mine";
const CUID = "cabcdefghijklmnopqrstuvwx";

vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/server/services/activity.service", () => ({ logActivity }));
vi.mock("@/lib/server/tenant", () => ({ getActiveTenant: async () => ({ id: TENANT }) }));
// The guards have their own tests; here they only say who is calling and which permission is asked.
vi.mock("@/lib/server/action-helpers", () => ({
  withActionPermission: async (asked: string[], run: (u: typeof user) => unknown) => (permissions(asked), run(user)),
}));
vi.mock("@/lib/server/api-helpers", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/api-helpers")>()),
  withPermissionAndRateLimit: (asked: string[], handler: (...args: unknown[]) => unknown) => {
    declared.push(asked);
    return (request: unknown, context: unknown) => handler(request, user, context);
  },
}));

import * as actions from "@/app/dashboard/samples/projects/actions";
import * as service from "@/app/dashboard/samples/projects/project.service";
import { projectSchema } from "@/app/dashboard/samples/projects/schema";
import { GET, POST } from "@/app/api/samples/projects/route";
import { DELETE, PUT } from "@/app/api/samples/projects/[id]/route";

const ctx = { tenant: { id: TENANT }, user: { id: "me", email: "me@example.com" } };
const input = { name: "Launch", status: "active" as const };
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([name, value]) => data.set(name, value));
  return data;
};
const json = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });
const request = (path = "", init?: ConstructorParameters<typeof NextRequest>[1]) => new NextRequest(`http://localhost/api/samples/projects${path}`, init);
const context = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.resetAllMocks();
  db.project.findMany.mockResolvedValue([]);
  db.project.count.mockResolvedValue(0);
  db.project.updateMany.mockResolvedValue({ count: 1 });
  db.project.deleteMany.mockResolvedValue({ count: 0 });
  db.tenantMember.findUnique.mockResolvedValue({ id: "m" });
});

describe("service: every query names the tenant", () => {
  it("lists a page of the tenant, with search and status in the database", async () => {
    await service.listProjectPage(TENANT, { skip: 10, take: 10, sort: "dueDate", order: "asc", search: "la", status: "done" });
    const [{ where, orderBy, skip, take }] = db.project.findMany.mock.calls[0];
    expect(where).toEqual({ tenantId: TENANT, name: { contains: "la", mode: "insensitive" }, status: "done" });
    expect(orderBy).toEqual([{ dueDate: { sort: "asc", nulls: "last" } }, { id: "asc" }]);
    expect([skip, take]).toEqual([10, 10]);
    expect(db.project.count).toHaveBeenCalledWith({ where });
  });

  it("finds, changes and deletes only inside the tenant", async () => {
    db.project.findFirst.mockResolvedValue(null);
    expect(await service.getProject(TENANT, "other")).toBeNull();
    expect(db.project.findFirst.mock.calls[0][0].where).toEqual({ id: "other", tenantId: TENANT });

    expect(await service.updateProject(ctx, "other", input)).toBe("not-found");
    expect(db.project.updateMany).not.toHaveBeenCalled();

    expect(await service.deleteProject(ctx, "other")).toBe(false);
    expect(db.project.deleteMany).toHaveBeenCalledWith({ where: { id: "other", tenantId: TENANT } });
  });

  it("writes the tenant itself and clears what is left out", async () => {
    await service.createProject(ctx, input);
    expect(db.project.create).toHaveBeenCalledWith({
      data: { name: "Launch", status: "active", dueDate: null, ownerId: null, tenantId: TENANT },
    });
  });

  it("writes what happened in the activity log, only when it worked", async () => {
    await service.createProject(ctx, input);
    expect(logActivity).toHaveBeenLastCalledWith(ctx, "project.created", "added the project “Launch”");

    db.project.findFirst.mockResolvedValue({ name: "Old", ownerId: null });
    await service.updateProject(ctx, "p", input);
    expect(logActivity).toHaveBeenLastCalledWith(ctx, "project.updated", "changed the project “Launch”");

    db.project.deleteMany.mockResolvedValue({ count: 1 });
    await service.deleteProject(ctx, "p");
    expect(logActivity).toHaveBeenLastCalledWith(ctx, "project.deleted", "deleted the project “Old”");

    logActivity.mockClear();
    db.project.deleteMany.mockResolvedValue({ count: 0 });
    await service.deleteProject(ctx, "other");
    db.project.findFirst.mockResolvedValue(null);
    await service.updateProject(ctx, "other", input);
    db.tenantMember.findUnique.mockResolvedValue(null);
    await service.createProject(ctx, { ...input, ownerId: "stranger" });
    expect(logActivity).not.toHaveBeenCalled();
  });

  it("only members can own a project, except the one who already does", async () => {
    db.tenantMember.findUnique.mockResolvedValue(null);
    expect(await service.createProject(ctx, { ...input, ownerId: "stranger" })).toBe("bad-owner");
    expect(db.tenantMember.findUnique.mock.calls[0][0].where).toEqual({
      tenantId_userId: { tenantId: TENANT, userId: "stranger" },
    });
    expect(db.project.create).not.toHaveBeenCalled();

    db.project.findFirst.mockResolvedValue({ ownerId: "left" });
    expect(await service.updateProject(ctx, "p", { ...input, ownerId: "left" })).toBe("ok");
    expect(await service.updateProject(ctx, "p", { ...input, ownerId: "stranger" })).toBe("bad-owner");
  });
});

describe("schema", () => {
  it("takes the date from a form or from JSON, and refuses what is not a date", () => {
    expect(projectSchema.parse({ ...input, dueDate: "2026-12-31" }).dueDate).toEqual(new Date("2026-12-31"));
    expect(projectSchema.safeParse({ ...input, dueDate: "soon" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...input, status: "late" }).success).toBe(false);
  });
});

describe("actions", () => {
  it("need the edit permission and show a stranger as an error at the owner field", async () => {
    db.tenantMember.findUnique.mockResolvedValue(null);
    const result = await actions.addProject(form({ name: "Launch", status: "active", ownerId: "stranger" }));
    expect(result).toMatchObject({ fieldErrors: { ownerId: expect.any(String) } });
    expect(permissions).toHaveBeenCalledWith(["samples:projects-edit"]);
  });

  it("say not found for a project of another tenant", async () => {
    db.project.findFirst.mockResolvedValue(null);
    expect(await actions.updateProject("other", form({ name: "Launch", status: "active" }))).toEqual({ error: "Project not found." });
    expect(await actions.removeProject("other")).toEqual({ error: "Project not found." });
  });
});

describe("API", () => {
  it("asks for the right permission", () => {
    expect(declared.map(([first]) => first)).toEqual([
      "samples:projects", "samples:projects-edit", "samples:projects-edit", "samples:projects-edit",
    ]);
  });

  it("lists the active tenant, and ignores a bad sort, status or page size", async () => {
    const response = await GET(request("?_sort=password&_order=sideways&status=hacked&_start=0&_end=100000&_search=x"));
    expect(response.status).toBe(200);
    const [{ where, orderBy, take }] = db.project.findMany.mock.calls[0];
    expect(where).toEqual({ tenantId: TENANT, name: { contains: "x", mode: "insensitive" } });
    expect(orderBy[0]).toEqual({ createdAt: "desc" });
    expect(take).toBe(100);
  });

  it("refuses bad input and a foreign id without touching other tenants", async () => {
    expect((await POST(request("", json({ name: "x" })))).status).toBe(400);
    expect((await POST(request("", { method: "POST", body: "{" }))).status).toBe(400);
    expect((await PUT(request("/x", json(input)), context("not-an-id"))).status).toBe(400);

    db.project.findFirst.mockResolvedValue(null);
    expect((await PUT(request(`/${CUID}`, json(input)), context(CUID))).status).toBe(404);
    expect((await DELETE(request(`/${CUID}`), context(CUID))).status).toBe(404);
    expect(db.project.deleteMany).toHaveBeenCalledWith({ where: { id: CUID, tenantId: TENANT } });
    expect(db.project.updateMany).not.toHaveBeenCalled();
  });

  it("adds a project with the date as text", async () => {
    expect((await POST(request("", json({ ...input, dueDate: "2026-12-31" })))).status).toBe(201);
    expect(db.project.create.mock.calls[0][0].data.dueDate).toEqual(new Date("2026-12-31"));
  });
});
