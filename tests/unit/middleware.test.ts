import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "../../middleware";

const open = (cookie?: string) =>
  middleware(
    new NextRequest("https://app.example.com/dashboard/settings?tab=a", {
      headers: cookie ? { cookie } : {},
    })
  );

describe("middleware", () => {
  it("sends signed-out visitors to the sign-in page and remembers where they were", () => {
    const location = new URL(open().headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("callbackUrl")).toBe("/dashboard/settings?tab=a");
  });

  it.each(["better-auth.session_token", "__Secure-better-auth.session_token"])(
    "lets a session through with the cookie %s",
    (name) => {
      expect(open(`${name}=abc.def`).headers.get("location")).toBeNull();
    }
  );
});
