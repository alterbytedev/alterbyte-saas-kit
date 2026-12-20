import { describe, expect, it } from "vitest";
import { toDirectConnection } from "@/lib/server/database-url";

describe("toDirectConnection", () => {
  it("leaves out the pooler of a Neon address and keeps the rest", () => {
    expect(
      toDirectConnection("postgresql://me:p-pooler.x@ep-a-1-pooler.ap-southeast-1.aws.neon.tech/my-db?sslmode=require")
    ).toBe("postgresql://me:p-pooler.x@ep-a-1.ap-southeast-1.aws.neon.tech/my-db?sslmode=require");
  });

  it.each([
    "postgresql://me:pw@ep-a-1.ap-southeast-1.aws.neon.tech/db",
    "postgresql://postgres:postgres@localhost:5432/nextjs_saas",
    "postgresql://me:pw@db-pooler.example.com/db",
  ])("does not touch %s", (url) => {
    expect(toDirectConnection(url)).toBe(url);
  });
});
