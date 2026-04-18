import type { Permission } from "./permissions";

/** Stored on the Prisma `User.role` column. Extend with care — existing rows need migration. */
export const ROLES = ["admin", "manager", "standard", "viewer"] as const;

export type Role = (typeof ROLES)[number];

/** Human-readable labels for UI (dropdowns, tables). */
export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  manager: "Manager",
  standard: "Standard User",
  viewer: "Viewer (read-only)",
};

/**
 * Canonical role → permissions. Used as static fallback for unit tests and
 * build-time type checks. Runtime uses DB-driven loader instead.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: ["app:dashboard", "app:account", "admin:users", "admin:site"],
  manager: ["app:dashboard", "app:account", "admin:users"],
  standard: ["app:dashboard", "app:account"],
  viewer: ["app:dashboard"],
};

