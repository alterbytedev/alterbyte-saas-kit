import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  parseBody,
  validateCuid,
  parsePagination,
  parseListQuery,
} from "@/lib/server/api-helpers";

/** 25-char CUID-style id: `c` + 24 lowercase alphanumeric. */
const validCuid = "c0123456789abcdefghijklmn";

describe("parseBody", () => {
  const schema = z.object({
    name: z.string().min(1, "Name is required"),
  });

  it("returns success with parsed data", () => {
    const result = parseBody(schema, { name: "x" });
    expect(result).toEqual({ success: true, data: { name: "x" } });
  });

  it("returns first Zod error message on failure", () => {
    const result = parseBody(schema, { name: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Name is required");
    }
  });
});

describe("validateCuid", () => {
  it("accepts valid CUID", () => {
    expect(validateCuid(validCuid)).toEqual({ valid: true });
  });

  it("rejects empty or non-string", () => {
    expect(validateCuid("")).toEqual({
      valid: false,
      error: "Invalid id",
    });
    expect(validateCuid(null as unknown as string)).toEqual({
      valid: false,
      error: "Invalid id",
    });
  });

  it("rejects wrong format", () => {
    expect(validateCuid("not-a-cuid")).toEqual({
      valid: false,
      error: "Invalid id format",
    });
    expect(validateCuid("d0123456789abcdefghijklmn")).toEqual({
      valid: false,
      error: "Invalid id format",
    });
  });
});

describe("parsePagination", () => {
  it("defaults skip 0 and take 10 when params missing", () => {
    const { skip, take } = parsePagination(new URLSearchParams());
    expect(skip).toBe(0);
    expect(take).toBe(10);
  });

  it("parses _start and _end", () => {
    const params = new URLSearchParams({ _start: "20", _end: "40" });
    expect(parsePagination(params)).toEqual({ skip: 20, take: 20 });
  });

  it("treats NaN _start as skip 0", () => {
    const params = new URLSearchParams({ _start: "abc", _end: "10" });
    expect(parsePagination(params)).toEqual({ skip: 0, take: 10 });
  });

  it("clamps negative skip to 0", () => {
    const params = new URLSearchParams({ _start: "-5", _end: "10" });
    expect(parsePagination(params).skip).toBe(0);
  });

  it("keeps the page size far into a list, and is empty past the end", () => {
    const params = new URLSearchParams({
      _start: "10010",
      _end: "10020",
    });
    expect(parsePagination(params)).toEqual({ skip: 10_010, take: 10 });
    const beyond = new URLSearchParams({ _start: "999990", _end: "1000000" });
    expect(parsePagination(beyond).take).toBe(0);
  });

  it("caps take at 100", () => {
    const params = new URLSearchParams({ _start: "0", _end: "500" });
    expect(parsePagination(params).take).toBe(100);
  });
});

describe("parseListQuery", () => {
  const fields = ["createdAt", "name"] as const;
  const read = (query: string) => parseListQuery(new URLSearchParams(query), fields);

  it("takes a known field, and the default for anything else", () => {
    expect(read("_sort=name&_order=asc")).toMatchObject({ sort: "name", order: "asc" });
    expect(read("_sort=password&_order=x")).toMatchObject({ sort: "createdAt", order: "desc" });
  });

  it("cleans the search text", () => {
    expect(read("_search=%20ana%20").search).toBe("ana");
    expect(read("_search=%20").search).toBeUndefined();
    expect(read(`_search=${"a".repeat(500)}`).search).toHaveLength(100);
  });
});
