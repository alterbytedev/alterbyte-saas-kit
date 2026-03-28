#!/usr/bin/env npx tsx
import { existsSync, rmSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const pathsToRemove = [
  "src/app/dashboard/example-features",
  "src/app/api/products",
  "src/app/api/customers",
  "src/app/api/external-data",
  "src/app/api/upload",
  "src/components/dashboard/ProductForm.tsx",
  "src/components/dashboard/CustomerForm.tsx",
  "src/components/dashboard/ExternalDataClient.tsx",
  "src/components/dashboard/FileUploadExample.tsx",
  "src/components/dashboard/samples",
  "src/lib/server/services/product.service.ts",
  "src/lib/server/services/customer.service.ts",
  "src/lib/validation/product.ts",
  "src/lib/validation/customer.ts",
  "src/lib/server/external-api.ts",
  "src/lib/types/external.ts",
  "docs/EXTERNAL_API_TOKEN.md",
];

function removePath(relativePath: string) {
  const fullPath = join(root, relativePath);
  if (!existsSync(fullPath)) {
    console.log(`Skipping missing path: ${relativePath}`);
    return;
  }

  rmSync(fullPath, { recursive: true, force: true });
  console.log(`Removed ${relativePath}`);
}

pathsToRemove.forEach(removePath);

const navPath = join(root, "src/config/nav.ts");
const navContent = `import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Shield, Settings, House } from "lucide-react";

export interface NavItem {
  href?: string;
  label: string;
  icon: LucideIcon;
  resource?: string;
  roles?: string[];
  children?: NavItem[];
}

export const dashboardNavItems: NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/admin", label: "Dashboard Admin", icon: Shield, roles: ["admin"] },
  { href: "/dashboard/settings", label: "Account Settings", icon: Settings },
];
`;
writeFileSync(navPath, navContent.trim() + "\n");
console.log("Reset nav configuration.");

const schemaPath = join(root, "prisma/schema.prisma");
const schemaContent = readFileSync(schemaPath, "utf-8");
function stripModel(schema: string, model: string) {
  const regex = new RegExp(`model ${model} {[\\s\\S]*?}\\n?`, "m");
  return schema.replace(regex, "");
}
let strippedSchema = stripModel(schemaContent, "Customer");
strippedSchema = stripModel(strippedSchema, "Product");
writeFileSync(schemaPath, strippedSchema.trimEnd() + "\n");
console.log("Removed Customer and Product models from Prisma schema.");

const seedPath = join(root, "prisma/seed.ts");
const seedContent = `import { PrismaClient } from "../src/generated/prisma";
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
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
`;
writeFileSync(seedPath, seedContent.trim() + "\n");
console.log("Cleaned prisma seed file.");

const apiDocPath = join(root, "docs/API.md");
const apiDocContent = `# API Reference

All API routes return JSON. Success: { data: T } or { data: T[], total: number }. Error: { error: string }.

Authentication: Cookie-based session (Better Auth). Include credentials for same-origin requests.

## Health

### GET /api/health

No auth required.

**Response:** { status: "ok" }

---

## Auth

### POST /api/auth/sign-out

Invalidates the current session (Better Auth sign-out).

---

## Error Codes

| Status | Meaning |
|--------|---------|
| 400    | Validation error or invalid id format |
| 401    | Unauthenticated |
| 404    | Not found |
| 429    | Rate limited |
| 500    | Server error |
| 503    | Service not configured (e.g. R2) |

---

**Note:** Example feature APIs (Products, Customers, External Data, File Upload) are removed when you run \`npm run remove:examples\`.
`;
writeFileSync(apiDocPath, apiDocContent.trim() + "\n");
console.log("Updated docs/API.md to focus on shared endpoints.");

console.log("Example features removed. Run `npx prisma migrate dev --name remove-examples` to apply schema changes.");
