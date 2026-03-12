import { PrismaClient } from "../src/generated/prisma";
import * as argon2 from "argon2";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();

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

  const existing = await prisma.user.findUnique({
    where: { email: creds.email },
  });

  if (existing) {
    if (existing.role === "admin") {
      console.log("Admin already exists:", creds.email);
      return;
    }
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: "admin" },
    });
    console.log("Admin role assigned:", creds.email);
    return;
  }

  const passwordHash = await argon2.hash(creds.password, {
    type: argon2.argon2id,
  });

  await prisma.user.create({
    data: {
      id: randomUUID(),
      email: creds.email,
      role: "admin",
      passwordHash,
    },
  });

  console.log("Admin created:", creds.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
