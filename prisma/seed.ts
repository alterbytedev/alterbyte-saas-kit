import "dotenv/config";
import { prisma } from "@/lib/server/prisma";
import { randomUUID } from "node:crypto";
import { hashPassword } from "@/lib/server/password";
import { siteConfig } from "@/config/site";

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

/** A first tenant, so the super admin can try everything at once. */
async function giveTenant(userId: string) {
  if (await prisma.tenantMember.findUnique({ where: { userId } })) return;
  await prisma.tenant.create({
    data: { name: siteConfig.name, members: { create: { userId, role: "admin" } } },
  });
}

async function main() {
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

  // This runs on every deploy. A super admin keeps the password they chose.
  if (existing?.superAdmin && existing.accounts.length > 0) {
    await giveTenant(existing.id);
    console.log("Admin already exists, left as it is.");
    return;
  }

  const passwordHash = await hashPassword(creds.password);

  // Someone may have signed up with this email first. Before it becomes superAdmin,
  // replace their password and sign them out.
  if (existing) {
    await prisma.session.deleteMany({ where: { userId: existing.id } });
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        email,
        name,
        superAdmin: true,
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

    await giveTenant(existing.id);
    console.log("Admin updated (password, superAdmin, verification):", email);
    return;
  }

  const id = randomUUID();

  await prisma.user.create({
    data: {
      id,
      name,
      email,
      superAdmin: true,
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

  await giveTenant(id);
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
