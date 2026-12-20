/**
 * Everything the app can allow, as `resource:action`. Saved roles point to these
 * keys, so never rename one that is in use.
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
  // samples:start
  /** Open the protected sample page */
  "samples:protected",
  // samples:end
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  "app:dashboard": "Access Dashboard",
  "app:account": "Manage Own Account",
  "admin:users": "Manage Users",
  "admin:site": "Manage Site Configuration",
  // samples:start
  "samples:protected": "Open the protected sample page",
  // samples:end
};
