import { expect, it, vi } from "vitest";

const project = vi.hoisted(() => ({ findMany: vi.fn(), deleteMany: vi.fn() }));
vi.mock("@/lib/server/prisma", () => ({ prisma: { project } }));

import { deleteProject, listProjects } from "@/app/dashboard/samples/projects/project.service";

it("project queries always name the workspace", async () => {
  project.deleteMany.mockResolvedValue({ count: 0 });
  await listProjects("mine");
  expect(project.findMany.mock.calls[0][0].where).toEqual({ workspaceId: "mine" });
  expect(await deleteProject("mine", "row-of-another-workspace")).toBe(false);
  expect(project.deleteMany).toHaveBeenCalledWith({
    where: { id: "row-of-another-workspace", workspaceId: "mine" },
  });
});
