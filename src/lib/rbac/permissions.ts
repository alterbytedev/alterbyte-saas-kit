/**
 * Application permission catalog. Add new entries here and map them in
 * {@link ROLE_PERMISSIONS}. Use `resource:action` for stable, grep-friendly names.
 */
export const PERMISSIONS = [
  /** Access dashboard overview and main app shell */
  "app:dashboard",
  /** Manage own profile, password, and account settings */
  "app:account",
  /** List/create/update users (admin area) */
  "admin:users",
  /** Toggle signup, forgot-password, and other site-wide flags */
  "admin:site",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  "app:dashboard": "Access Dashboard",
  "app:account": "Manage Own Account",
  "admin:users": "Manage Users",
  "admin:site": "Manage Site Configuration",
};
