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

  const existing = await prisma.user.findUnique({
    where: { email: creds.email },
  });

  if (existing) {
    if (existing.role === "admin") {
      if (!existing.emailVerified) {
        await prisma.user.update({
          where: { id: existing.id },
          data: { emailVerified: true },
        });
        console.log("Admin email marked verified:", creds.email);
      } else {
        console.log("Admin already exists:", creds.email);
      }
      return;
    }
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: "admin", emailVerified: true },
    });
    console.log("Admin role assigned (email verified):", creds.email);
    return;
  }

  const passwordHash = await argon2.hash(creds.password, {
    type: argon2.argon2id,
  });

  const id = randomUUID();
  const name = creds.email.split("@")[0] || "Admin";

  await prisma.user.create({
    data: {
      id,
      name,
      email: creds.email,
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

  console.log("Admin created:", creds.email);

  // Seed sample data in development for demo purposes
  if (process.env.NODE_ENV === "development") {
    const productCount = await prisma.product.count();
    if (productCount === 0) {
      await prisma.product.createMany({
        data: [
          { name: "Starter Plan", description: "For individuals and small projects" },
          { name: "Pro Plan", description: "For growing teams" },
          { name: "Enterprise Plan", description: "For large organizations" },
          { name: "API Access", description: "Programmatic access to all features" },
          { name: "Premium Support", description: "24/7 dedicated support" },
        ],
      });
      console.log("Sample products created");
    }

    const customerCount = await prisma.customer.count();
    if (customerCount === 0) {
      await prisma.customer.createMany({
        data: [
          { name: "Acme Corp", email: "contact@acme.com", city: "San Francisco", companyName: "Acme Corporation" },
          { name: "TechStart Inc", email: "hello@techstart.io", city: "New York", companyName: "TechStart Inc" },
          { name: "Global Solutions", email: "info@globalsol.com", city: "London", companyName: "Global Solutions Ltd" },
          { name: "Innovate Labs", email: "team@innovatelabs.dev", city: "Austin", companyName: "Innovate Labs" },
          { name: "DataFlow Systems", email: "sales@dataflow.io", city: "Seattle", companyName: "DataFlow Systems" },
        ],
      });
      console.log("Sample customers created");
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
