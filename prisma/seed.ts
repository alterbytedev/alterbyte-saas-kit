import "dotenv/config";
import { prisma } from "@/lib/server/prisma";
import * as argon2 from "argon2";
import { randomUUID } from "node:crypto";
import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac/permissions";

const SEED_PERMISSIONS = PERMISSIONS.map((key) => ({ key, label: PERMISSION_LABELS[key] }));

const SEED_ROLES = [
  { name: "admin", label: "Administrator", permissions: ["app:dashboard", "app:account", "admin:users", "admin:site"] },
  { name: "manager", label: "Manager", permissions: ["app:dashboard", "app:account", "admin:users"] },
  { name: "standard", label: "Standard User", permissions: ["app:dashboard", "app:account"] },
  { name: "viewer", label: "Viewer (read-only)", permissions: ["app:dashboard"] },
] as const;

async function seedRbac() {
  for (const perm of SEED_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key: perm.key },
      update: { label: perm.label },
      create: perm,
    });
  }

  for (const roleData of SEED_ROLES) {
    const role = await prisma.role.upsert({
      where: { name: roleData.name },
      update: { label: roleData.label, isSystem: true },
      create: { name: roleData.name, label: roleData.label, isSystem: true },
    });

    const perms = await prisma.permission.findMany({
      where: { key: { in: [...roleData.permissions] } },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })),
    });
  }

  console.log("RBAC roles and permissions seeded.");
}

const DEV_ADMIN_EMAIL = "admin@admin.com";
const DEV_ADMIN_PASSWORD = "admin123";

function getAdminCredentials(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (email && password) {
    return { email, password };
  }

  if (process.env.NODE_ENV === "development") {
    return { email: DEV_ADMIN_EMAIL, password: DEV_ADMIN_PASSWORD };
  }

  return null;
}

async function main() {
  await seedRbac();

  const creds = getAdminCredentials();
  if (!creds) {
    console.log("Skipping admin seed (set ADMIN_EMAIL and ADMIN_PASSWORD in production)");
    return;
  }

  const email = creds.email.toLowerCase().trim();
  const name = email.split("@")[0] || "Admin";

  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    include: {
      accounts: { where: { providerId: "credential" } },
    },
  });

  // This runs on every deploy. An admin keeps the password they chose.
  if (existing?.role === "admin" && existing.accounts.length > 0) {
    console.log("Admin already exists, left as it is.");
    return;
  }

  const passwordHash = await argon2.hash(creds.password, {
    type: argon2.argon2id,
  });

  // Someone may have signed up with this email first. Before it becomes admin,
  // replace their password and sign them out.
  if (existing) {
    await prisma.session.deleteMany({ where: { userId: existing.id } });
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        email,
        name,
        role: "admin",
        emailVerified: true,
      },
    });

    const credential = existing.accounts[0];
    if (credential) {
      await prisma.account.update({
        where: { id: credential.id },
        data: { password: passwordHash, issuer: "local:credential" },
      });
    } else {
      await prisma.account.create({
        data: {
          id: randomUUID(),
          accountId: existing.id,
          providerId: "credential",
          issuer: "local:credential",
          userId: existing.id,
          password: passwordHash,
        },
      });
    }

    console.log("Admin updated (password, role, verification):", email);
    return;
  }

  const id = randomUUID();

  await prisma.user.create({
    data: {
      id,
      name,
      email,
      role: "admin",
      emailVerified: true,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          issuer: "local:credential",
          password: passwordHash,
        },
      },
    },
  });

  console.log("Admin created:", email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
