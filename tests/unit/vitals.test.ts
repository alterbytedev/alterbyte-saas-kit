import { describe, expect, it } from "vitest";
import { vitalSchema } from "@/lib/vitals";

describe("page speed reports", () => {
  const good = { name: "LCP", value: 1234.5, rating: "good", path: "/home" };

  it("accepts a measurement of a page", () => {
    expect(vitalSchema.safeParse(good).success).toBe(true);
  });

  it("refuses an unknown measurement, rating or path", () => {
    expect(vitalSchema.safeParse({ ...good, name: "FOO" }).success).toBe(false);
    expect(vitalSchema.safeParse({ ...good, rating: "great" }).success).toBe(false);
    expect(vitalSchema.safeParse({ ...good, path: "home" }).success).toBe(false);
  });

  it("refuses a value that is not a finite number", () => {
    expect(vitalSchema.safeParse({ ...good, value: Number.NaN }).success).toBe(false);
    expect(vitalSchema.safeParse({ ...good, value: -1 }).success).toBe(false);
  });
});
