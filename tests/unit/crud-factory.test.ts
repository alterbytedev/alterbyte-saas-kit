import { describe, it, expect, vi, beforeEach } from "vitest";
import { createCrudService } from "@/lib/server/services/crud-factory";

type Row = { id: string; name: string };

describe("createCrudService", () => {
  const delegate = {
    findMany: vi.fn().mockResolvedValue([] as Row[]),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn().mockResolvedValue(0),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(delegate.findMany).mockResolvedValue([]);
    vi.mocked(delegate.count).mockResolvedValue(0);
  });

  const baseList = {
    skip: 0,
    take: 10,
    sort: "name",
    order: "asc" as const,
  };

  it("falls back to defaultSort and desc when sort/order invalid", async () => {
    const service = createCrudService<Row, { name: string }>(delegate, [
      "name",
      "createdAt",
    ]);

    await service.list({
      ...baseList,
      sort: "not-a-column",
      order: "invalid" as "asc",
    });

    expect(delegate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { name: "desc" },
      })
    );
    expect(delegate.count).toHaveBeenCalledWith({ where: undefined });
  });

  it("applies search with trimmed contains and default searchField", async () => {
    const service = createCrudService<Row, { name: string }>(delegate, [
      "name",
    ]);

    await service.list({
      ...baseList,
      search: "  Acme  ",
    });

    const where = {
      name: { contains: "Acme", mode: "insensitive" as const },
    };
    expect(delegate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where })
    );
    expect(delegate.count).toHaveBeenCalledWith({ where });
  });

  it("uses custom searchField for filter", async () => {
    const service = createCrudService<Row, { name: string }>(delegate, [
      "name",
    ]);

    await service.list({
      ...baseList,
      search: "x",
      searchField: "email",
    });

    const where = {
      email: { contains: "x", mode: "insensitive" as const },
    };
    expect(delegate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where })
    );
  });

  it("omits where when search is empty or whitespace-only", async () => {
    const service = createCrudService<Row, { name: string }>(delegate, [
      "name",
    ]);

    await service.list({ ...baseList, search: "   " });
    expect(delegate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: undefined })
    );
  });
});
