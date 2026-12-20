/**
 * Application permission catalog — the API contract for access control.
 *
 * Permissions define *what actions are possible* in the system. They are code-reviewed,
 * version-controlled, and stable — treat them like any public API. Every new permission
 * requires a code change and deployment.
 *
 * **Workflow:**
 * 1. Add permission here with a clear description
 * 2. Update {@link ROLE_PERMISSIONS} to assign it to built-in roles
 * 3. Run migrations if needed (usually not)
 * 4. Deploy to production
 * 5. Admins can then assign it to custom roles via the admin UI
 *
 * **Naming:** Use `resource:action` format for grep-friendly, stable names.
 * Examples: `user:create`, `report:export`, `testing:edit`.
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
