import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ env: { APP_URL: "https://app.example.com" } }));

import { apiOperations, buildOpenApi } from "@/config/api-docs";
import { GET } from "@/app/api/openapi.json/route";

type Operation = { security: unknown; parameters: { name: string }[] };
const pathsOf = (doc: ReturnType<typeof buildOpenApi>) => doc.paths as Record<string, Record<string, Operation>>;

describe("API document", () => {
  it("describes every listed route with its method and whether it needs sign-in", () => {
    const doc = buildOpenApi("https://app.example.com");
    expect(doc.openapi).toBe("3.1.0");
    expect(pathsOf(doc)["/api/health"].get.security).toEqual([]);
    // samples:start
    expect(pathsOf(doc)["/api/samples/survey/export"].get.security).toEqual([{ session: [] }]);
    // samples:end
  });

  // samples:start
  it("names the query parameters that the route reads", () => {
    const doc = buildOpenApi("https://app.example.com");
    const names = pathsOf(doc)["/api/samples/photos"].get.parameters.map((parameter) => parameter.name);
    expect(names).toEqual(["cursor"]);
  });
  // samples:end

  it("has a unique entry for each method and path", () => {
    const keys = apiOperations.map((operation) => `${operation.method} ${operation.path}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("is served as JSON with the site address", async () => {
    const response = GET();
    expect(response.headers.get("Content-Type")).toContain("application/json");
    const body = (await response.json()) as { servers: { url: string }[] };
    expect(body.servers[0].url).toBe("https://app.example.com");
  });
});
