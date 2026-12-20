/**
 * Whether someone may manage a person, or give out a role, with these permissions.
 * Nobody can hand out or take over more than they have. `admin:site` is the
 * exception: it decides what every role allows, so nothing is above it.
 */
export function canManage(own: readonly string[], other: readonly string[]): boolean {
  return own.includes("admin:site") || other.every((permission) => own.includes(permission));
}
