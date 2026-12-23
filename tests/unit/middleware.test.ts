import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "../../middleware";

const open = (cookie?: string) =>
  middleware(
    new NextRequest("https://app.example.com/dashboard/settings?tab=a", {
      headers: cookie ? { cookie } : {},
    })
  );

const askApi = (origin: string) =>
  middleware(new NextRequest(`${process.env.APP_URL ?? "http://localhost:3000"}/api/x`, { headers: { origin } }));

describe("middleware", () => {
  it.each(["null", "https://evil.example"])("does not let %s read the API", (origin) => {
    const { headers } = askApi(origin);
    expect(headers.get("access-control-allow-origin")).toBeNull();
    expect(headers.get("access-control-allow-credentials")).toBeNull();
    expect(headers.get("vary")).toContain("Origin");
  });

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
