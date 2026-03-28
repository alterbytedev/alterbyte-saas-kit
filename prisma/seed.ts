import "dotenv/config";
import { prisma } from "../src/lib/server/prisma";
import * as argon2 from "argon2";
import { randomUUID } from "node:crypto";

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
  const creds = getAdminCredentials();
  if (!creds) {
    console.log("Skipping admin seed (set ADMIN_EMAIL and ADMIN_PASSWORD in production)");
    return;
  }

  const email = creds.email.toLowerCase().trim();
  const name = email.split("@")[0] || "Admin";

  const passwordHash = await argon2.hash(creds.password, {
    type: argon2.argon2id,
  });

  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    include: {
      accounts: { where: { providerId: "credential" } },
    },
  });

  if (existing) {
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
        data: { password: passwordHash },
      });
    } else {
      await prisma.account.create({
        data: {
          id: randomUUID(),
          accountId: existing.id,
          providerId: "credential",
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
