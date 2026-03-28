import { describe, it, expect } from "vitest";
import {
  getPermissionsForRole,
  roleHasAllPermissions,
  roleHasAnyPermission,
  roleHasPermission,
  ROLE_PERMISSIONS,
} from "@/lib/rbac";

describe("rbac", () => {
  it("admin has all catalog permissions", () => {
    const perms = getPermissionsForRole("admin");
    expect(perms).toContain("admin:users");
    expect(perms).toContain("admin:site");
    expect(perms).toContain("app:dashboard");
    expect(perms).toContain("app:account");
  });

  it("manager has user management but not site-wide settings", () => {
    const perms = getPermissionsForRole("manager");
    expect(perms).toContain("app:dashboard");
    expect(perms).toContain("app:account");
    expect(perms).toContain("admin:users");
    expect(perms).not.toContain("admin:site");
  });

  it("standard has app permissions but not admin", () => {
    const perms = getPermissionsForRole("standard");
    expect(perms).toContain("app:dashboard");
    expect(perms).toContain("app:account");
    expect(perms).not.toContain("admin:users");
  });

  it("viewer has dashboard only", () => {
    const perms = getPermissionsForRole("viewer");
    expect(perms).toEqual(["app:dashboard"]);
  });

  it("roleHasPermission checks single permission", () => {
    expect(roleHasPermission("admin", "admin:users")).toBe(true);
    expect(roleHasPermission("standard", "admin:users")).toBe(false);
    expect(roleHasPermission("manager", "admin:site")).toBe(false);
  });

  it("roleHasAnyPermission", () => {
    expect(
      roleHasAnyPermission("standard", ["admin:users", "app:dashboard"])
    ).toBe(true);
    expect(
      roleHasAnyPermission("viewer", ["admin:users", "app:account"])
    ).toBe(false);
  });

  it("roleHasAllPermissions", () => {
    expect(
      roleHasAllPermissions("admin", ["admin:users", "app:dashboard"])
    ).toBe(true);
    expect(
      roleHasAllPermissions("standard", ["admin:users", "app:dashboard"])
    ).toBe(false);
  });

  it("ROLE_PERMISSIONS lists every role", () => {
    expect(Object.keys(ROLE_PERMISSIONS).sort()).toEqual([
      "admin",
      "manager",
      "standard",
      "viewer",
    ]);
  });
});
