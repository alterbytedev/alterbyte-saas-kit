import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS, ROLE_PERMISSIONS, type Role } from "@/lib/rbac";

/** A small database: permission keys with labels, and what each role has. */
const { db, prisma } = vi.hoisted(() => {
  const db = { permissions: new Map<string, string>(), roles: new Map<string, Set<string>>() };
  const tx = {
    permission: {
      findMany: async ({ where }: { where?: { key: { in: string[] } } } = {}) =>
        [...db.permissions]
          .filter(([key]) => !where || where.key.in.includes(key))
          .map(([key, label]) => ({ id: key, key, label })),
      createMany: async ({ data }: { data: { key: string; label: string }[] }) =>
        data.forEach(({ key, label }) => db.permissions.set(key, label)),
      update: async ({ where, data }: { where: { key: string }; data: { label: string } }) =>
        db.permissions.set(where.key, data.label),
    },
    role: {
      findMany: async () => [...db.roles.keys()].map((name) => ({ id: name, name })),
      create: async ({ data }: { data: { name: string } }) => {
        db.roles.set(data.name, new Set());
        return { id: data.name, name: data.name };
      },
    },
    rolePermission: {
      createMany: async ({ data }: { data: { roleId: string; permissionId: string }[] }) =>
        data.forEach(({ roleId, permissionId }) => db.roles.get(roleId)?.add(permissionId)),
    },
  };
  return { db, prisma: { $transaction: (run: (client: typeof tx) => Promise<void>) => run(tx) } };
});

vi.mock("@/lib/server/prisma", () => ({ prisma }));

import { syncAccess } from "@/lib/server/sync-access";

const access = (role: Role) => [...(db.roles.get(role) ?? [])].sort();

beforeEach(async () => {
  db.permissions.clear();
  db.roles.clear();
  await syncAccess();
});

describe("syncAccess", () => {
  it("fills an empty database with the built-in roles", () => {
    expect([...db.permissions.keys()].sort()).toEqual([...PERMISSIONS].sort());
    expect(access("manager")).toEqual([...ROLE_PERMISSIONS.manager].sort());
  });

  it("keeps what an admin took away or added", async () => {
    db.roles.get("manager")?.delete("admin:users");
    db.roles.get("viewer")?.add("app:account");
    await syncAccess();
    expect(access("manager")).not.toContain("admin:users");
    expect(access("viewer")).toContain("app:account");
  });

  it("gives a new permission once, to the roles that start with it", async () => {
    db.permissions.delete("app:account");
    db.roles.forEach((keys) => keys.delete("app:account"));
    await syncAccess();
    expect(access("standard")).toContain("app:account");
    expect(access("viewer")).not.toContain("app:account");
  });

  it("always gives administrators everything", async () => {
    db.roles.get("admin")?.clear();
    await syncAccess();
    expect(access("admin")).toEqual([...PERMISSIONS].sort());
  });
});
