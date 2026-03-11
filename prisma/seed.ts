import { PrismaClient } from "../src/generated/prisma";
import * as argon2 from "argon2";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();

const DEFAULT_ADMIN_EMAIL = "admin@admin.com";
const DEFAULT_ADMIN_PASSWORD = "admin123";

async function main() {
  if (process.env.NODE_ENV !== "development") {
    console.log("Skipping default admin seed (not in development)");
    return;
  }

  const existing = await prisma.user.findUnique({
    where: { email: DEFAULT_ADMIN_EMAIL },
  });

  if (existing) {
    console.log("Default admin already exists:", DEFAULT_ADMIN_EMAIL);
    return;
  }

  const passwordHash = await argon2.hash(DEFAULT_ADMIN_PASSWORD, {
    type: argon2.argon2id,
  });

  await prisma.user.create({
    data: {
      id: randomUUID(),
      email: DEFAULT_ADMIN_EMAIL,
      role: "admin",
      passwordHash,
    },
  });

  console.log("Default admin created:", DEFAULT_ADMIN_EMAIL);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
