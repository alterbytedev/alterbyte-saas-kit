// @vitest-environment node
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({
  env: {
    R2_ACCOUNT_ID: "acc",
    R2_ACCESS_KEY_ID: "id",
    R2_SECRET_ACCESS_KEY: "secret",
    R2_BUCKET_NAME: "files",
    R2_PUBLIC_URL: "https://cdn.example.com/",
  },
}));

import { getPublicUrl, getSignedUrlForKey } from "@/lib/server/r2";

it("makes private links expire, also when the bucket has a public address", async () => {
  const link = new URL(await getSignedUrlForKey("a/b.pdf", 60));
  expect(link.hostname).not.toBe("cdn.example.com");
  expect(link.searchParams.get("X-Amz-Expires")).toBe("60");
  expect(getPublicUrl("a/my file.png")).toBe("https://cdn.example.com/a/my%20file.png");
});
