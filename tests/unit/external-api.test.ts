import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fetchExternalData } from "@/lib/server/external-api";

describe("fetchExternalData", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, options?: RequestInit) => {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([{ id: 1, title: "Test" }]),
        } as Response);
      })
    );
  });

  afterEach(() => {
    vi.stubGlobal("fetch", originalFetch);
    vi.restoreAllMocks();
  });

  it("fetches data successfully", async () => {
    const data = await fetchExternalData<{ id: number; title: string }[]>(
      "https://api.example.com/data"
    );
    expect(data).toEqual([{ id: 1, title: "Test" }]);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://api.example.com/data",
      expect.objectContaining({
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
      })
    );
  });

  it("passes Bearer token in Authorization header when provided", async () => {
    await fetchExternalData("https://api.example.com/data", {
      token: "secret-token-123",
    });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://api.example.com/data",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer secret-token-123",
        }),
      })
    );
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          statusText: "Unauthorized",
        } as Response)
      )
    );

    await expect(
      fetchExternalData("https://api.example.com/data")
    ).rejects.toThrow("External API error: 401 Unauthorized");
  });

  it("handles fetch errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("Network error")))
    );

    await expect(
      fetchExternalData("https://api.example.com/data")
    ).rejects.toThrow("Network error");
  });
});
