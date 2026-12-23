import { expect, it } from "vitest";
import { getPathAfterLogin } from "@/config/auth-paths";

it("goes back to the page that asked to sign in", () => {
  expect(getPathAfterLogin("/dashboard/settings?tab=a")).toBe("/dashboard/settings?tab=a");
  expect(getPathAfterLogin("/dashboard")).toBe("/dashboard");
});

it.each([
  undefined,
  "",
  "https://evil.example/dashboard",
  "//evil.example/dashboard",
  "/\\evil.example/dashboard",
  "javascript:alert(1)",
  "/dashboardx",
  "/dashboard/../api/auth/sign-out",
  "/login",
])("never leaves the dashboard for %s", (address) => {
  expect(getPathAfterLogin(address)).toBe("/dashboard");
});
