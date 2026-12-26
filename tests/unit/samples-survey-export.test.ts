import { beforeEach, describe, expect, it, vi } from "vitest";

const { db } = vi.hoisted(() => ({ db: { surveyResponse: { findMany: vi.fn() } } }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("@/lib/server/tenant", () => ({ getActiveTenant: async () => ({ id: "t1" }) }));
// The guard has its own tests; here it only passes the request on.
vi.mock("@/lib/server/api-helpers", () => ({
  withPermissionAndRateLimit: (_asked: string[], handler: (...args: unknown[]) => unknown) => (request: unknown) =>
    handler(request, { id: "me" }),
}));

import { GET } from "@/app/api/samples/survey/export/route";

beforeEach(() => vi.clearAllMocks());

describe("survey CSV", () => {
  it("is a file of the tenant's answers, with a header row and no spreadsheet formulas", async () => {
    db.surveyResponse.findMany.mockResolvedValue([
      {
        id: "r1",
        name: "=HYPERLINK(\"x\")",
        email: "",
        satisfaction: 4,
        recommend: "yes",
        favorites: ["price", "quality"],
        comment: "Good, very good",
        createdAt: new Date("2026-12-01T10:00:00.000Z"),
      },
    ]);
    const response = (await GET({} as never)) as Response;
    expect(response.headers.get("Content-Disposition")).toContain("customer-survey.csv");
    const text = await response.text();
    const [header, row] = text.split("\r\n");
    expect(header).toBe("Date,Name,Email,Satisfaction (1-5),Recommend,Likes,Comment");
    expect(row).toContain("'=HYPERLINK");
    expect(row).toContain(',Price; Quality,');
    expect(row).toContain('"Good, very good"');
    expect(db.surveyResponse.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "t1" }, take: 10000 }));
  });
});
