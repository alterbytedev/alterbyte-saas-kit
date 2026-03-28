#!/usr/bin/env npx tsx
/**
 * Generate a full CRUD resource scaffold.
 *
 * Usage: npm run generate:resource <resource-name>
 * Example: npm run generate:resource product
 *
 * Creates: Prisma model, Zod schema, API routes, pages, form component, nav entry.
 * After running, execute: npx prisma db push (or migrate)
 */

import { writeFileSync, readFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const resourceName = process.argv[2];
if (!resourceName || !/^[a-z][a-z0-9-]*$/.test(resourceName)) {
  console.error("Usage: npm run generate:resource <resource-name>");
  console.error("Example: npm run generate:resource product");
  console.error("Resource name must be lowercase, alphanumeric with optional hyphens.");
  process.exit(1);
}

const root = join(__dirname, "..");
const singular = resourceName;
const plural = `${singular}s`;
const Pascal = singular
  .split("-")
  .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
  .join("");
const camel = singular
  .split("-")
  .map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1)))
  .join("");

function ensureDir(path: string) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
}

// 1. Prisma model
const prismaModel = `
model ${Pascal} {
  id          String   @id @default(cuid())
  name        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
`;

const schemaPath = join(root, "prisma", "schema.prisma");
let schema = readFileSync(schemaPath, "utf-8");
if (schema.includes(`model ${Pascal}`)) {
  console.error(`Model ${Pascal} already exists in schema.`);
  process.exit(1);
}
schema = schema.trimEnd() + prismaModel;
writeFileSync(schemaPath, schema);
console.log(`✓ Added Prisma model ${Pascal}`);

// 2. Zod schema
const validationPath = join(root, "src", "lib", "validation", `${singular}.ts`);
const validationContent = `import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const ${camel}Schema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export type ${Pascal}Input = z.infer<typeof ${camel}Schema>;
export type ${Pascal} = Prisma.${Pascal}GetPayload<{}>;
`;
writeFileSync(validationPath, validationContent);
console.log(`✓ Created ${validationPath}`);

// 3. Service (uses crud-factory)
const servicePath = join(root, "src", "lib", "server", "services", `${singular}.service.ts`);
const serviceContent = `import { prisma } from "@/lib/server/prisma";
import type { ${Pascal}, ${Pascal}Input } from "@/lib/validation/${singular}";
import { createCrudService } from "./crud-factory";

const ALLOWED_SORT_FIELDS = ["createdAt", "name"] as const;

const ${camel}Service = createCrudService<${Pascal}, ${Pascal}Input>(
  prisma.${camel},
  ALLOWED_SORT_FIELDS
);

export const list${Pascal}s = ${camel}Service.list;
export const get${Pascal}ById = ${camel}Service.getById;
export const create${Pascal} = ${camel}Service.create;
export const update${Pascal} = ${camel}Service.update;
export const delete${Pascal} = ${camel}Service.delete;
export const isAllowed${Pascal}Sort = ${camel}Service.isAllowedSort;
export const isAllowed${Pascal}Order = ${camel}Service.isAllowedOrder;

export type ${Pascal}ListOptions = Parameters<typeof list${Pascal}s>[0];
`;
ensureDir(join(root, "src", "lib", "server", "services"));
writeFileSync(servicePath, serviceContent);
console.log(`✓ Created ${servicePath}`);

// 4. API route - list + create
const apiListPath = join(root, "src", "app", "api", plural, "route.ts");
ensureDir(join(root, "src", "app", "api", plural));
const apiListContent = `import { NextRequest, NextResponse } from "next/server";
import { withAuthAndRateLimit, parseBody, parsePagination } from "@/lib/server/api-helpers";
import { ${camel}Schema } from "@/lib/validation/${singular}";
import {
  list${Pascal}s,
  create${Pascal},
  isAllowed${Pascal}Sort,
  isAllowed${Pascal}Order,
} from "@/lib/server/services/${singular}.service";

// For per-user data or role-gated APIs, switch to withAuthUserAndRateLimit / withRoleAndRateLimit (see USER_GUIDE §6).
export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const _sort = searchParams.get("_sort") ?? "createdAt";
  const _order = searchParams.get("_order") ?? "desc";

  const sort = isAllowed${Pascal}Sort(_sort) ? _sort : "createdAt";
  const order = isAllowed${Pascal}Order(_order) ? _order : "desc";

  const { skip, take } = parsePagination(searchParams);

  try {
    const { items, total } = await list${Pascal}s({ skip, take, sort, order });
    return NextResponse.json({ data: items, total });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch ${plural}" },
      { status: 500 }
    );
  }
});

export const POST = withAuthAndRateLimit(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const parsed = parseBody(${camel}Schema, body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const item = await create${Pascal}(parsed.data);
    return NextResponse.json({ data: item });
  } catch {
    return NextResponse.json(
      { error: "Failed to create ${singular}" },
      { status: 500 }
    );
  }
});
`;
writeFileSync(apiListPath, apiListContent);
console.log(`✓ Created ${apiListPath}`);

// 5. API route - get, update, delete
const apiDetailPath = join(root, "src", "app", "api", plural, "[id]", "route.ts");
ensureDir(join(root, "src", "app", "api", plural, "[id]"));
const apiDetailContent = `import { NextRequest, NextResponse } from "next/server";
import {
  withAuthAndRateLimit,
  parseBody,
  isPrismaNotFoundError,
  validateCuid,
} from "@/lib/server/api-helpers";
import { ${camel}Schema } from "@/lib/validation/${singular}";
import {
  get${Pascal}ById,
  update${Pascal},
  delete${Pascal},
} from "@/lib/server/services/${singular}.service";

// For per-user data or role-gated APIs, switch to withAuthUserAndRateLimit / withRoleAndRateLimit (see USER_GUIDE §6).
export const GET = withAuthAndRateLimit(
  async (
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const idCheck = validateCuid(id);
    if (!idCheck.valid) {
      return NextResponse.json({ error: idCheck.error }, { status: 400 });
    }

    try {
      const item = await get${Pascal}ById(id);

      if (!item) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      return NextResponse.json({ data: item });
    } catch {
      return NextResponse.json(
        { error: "Failed to fetch ${singular}" },
        { status: 500 }
      );
    }
  }
);

export const PUT = withAuthAndRateLimit(
  async (
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const idCheck = validateCuid(id);
    if (!idCheck.valid) {
      return NextResponse.json({ error: idCheck.error }, { status: 400 });
    }

    try {
      const body = await request.json();
      const parsed = parseBody(${camel}Schema, body);

      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }

      const item = await update${Pascal}(id, parsed.data);
      return NextResponse.json({ data: item });
    } catch (e) {
      if (isPrismaNotFoundError(e)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Failed to update ${singular}" },
        { status: 500 }
      );
    }
  }
);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PUT(request, context);
}

export const DELETE = withAuthAndRateLimit(
  async (
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const idCheck = validateCuid(id);
    if (!idCheck.valid) {
      return NextResponse.json({ error: idCheck.error }, { status: 400 });
    }

    try {
      await delete${Pascal}(id);
      return NextResponse.json({ data: null });
    } catch (e) {
      if (isPrismaNotFoundError(e)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Failed to delete ${singular}" },
        { status: 500 }
      );
    }
  }
);
`;
writeFileSync(apiDetailPath, apiDetailContent);
console.log(`✓ Created ${apiDetailPath}`);

// 6. Form component
const formPath = join(root, "src", "components", "dashboard", `${Pascal}Form.tsx`);
const formContent = `"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Input, FormField } from "@/components/ui";
import Link from "next/link";
import { ${camel}Schema, type ${Pascal}Input } from "@/lib/validation/${singular}";
import type { ${Pascal} } from "@/lib/validation/${singular}";

interface ${Pascal}FormProps {
  mode: "create" | "edit";
  defaultValues?: Partial<Pick<${Pascal}, "name" | "description">>;
  onSubmit: (values: ${Pascal}Input) => void;
  formLoading: boolean;
}

export function ${Pascal}Form({
  mode,
  defaultValues,
  onSubmit,
  formLoading,
}: ${Pascal}FormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<${Pascal}Input>({
    resolver: zodResolver(${camel}Schema),
    defaultValues: defaultValues ?? {
      name: "",
      description: "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4">
      <FormField id="name" label="Name" error={errors.name?.message}>
        <Input id="name" {...register("name")} />
      </FormField>
      <FormField id="description" label="Description" error={errors.description?.message}>
        <Input id="description" {...register("description")} />
      </FormField>
      <div className="flex gap-2">
        <Button type="submit" disabled={formLoading}>
          {formLoading ? (mode === "create" ? "Creating..." : "Saving...") : mode === "create" ? "Create" : "Save"}
        </Button>
        <Link href="/dashboard/${plural}">
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
      </div>
    </form>
  );
}
`;
writeFileSync(formPath, formContent);
console.log(`✓ Created ${formPath}`);

// 7. List page
const listPagePath = join(root, "src", "app", "dashboard", plural, "page.tsx");
ensureDir(join(root, "src", "app", "dashboard", plural));
const listPageContent = `"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, DataTable, Pagination } from "@/components/ui";
import { Plus, Pencil } from "lucide-react";
import { useCrudList } from "@/hooks";
import type { ${Pascal} } from "@/lib/validation/${singular}";

const PAGE_SIZE = 10;

const columns = [
  {
    key: "name",
    header: "Name",
    cell: (item: ${Pascal}) => <span className="font-medium">{item.name}</span>,
  },
  { key: "description", header: "Description", cell: (item: ${Pascal}) => item.description ?? "-" },
];

export default function ${Pascal}ListPage() {
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: items,
    total,
    pageCount,
    isLoading,
  } = useCrudList<${Pascal}>("${plural}", {
    page: currentPage,
    pageSize: PAGE_SIZE,
    sort: "createdAt",
    order: "desc",
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">${Pascal}s</h1>
        <Link href="/dashboard/${plural}/create">
          <Button>
            <Plus className="mr-2 size-4" />
            Add ${Pascal}
          </Button>
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={items}
        isLoading={isLoading}
        emptyMessage="No ${plural} yet."
        getRowId={(item) => item.id}
        actions={(item) => (
          <Link href={\`/dashboard/${plural}/edit/\${item.id}\`}>
            <Button variant="ghost" size="sm">
              <Pencil className="size-4" />
            </Button>
          </Link>
        )}
      />

      <Pagination
        page={currentPage}
        pageCount={pageCount}
        total={total}
        pageSize={PAGE_SIZE}
        showingCount={items.length}
        onPrevious={() => setCurrentPage((p) => p - 1)}
        onNext={() => setCurrentPage((p) => p + 1)}
      />
    </div>
  );
}
`;
writeFileSync(listPagePath, listPageContent);
console.log(`✓ Created ${listPagePath}`);

// 8. Create page
const createPagePath = join(root, "src", "app", "dashboard", plural, "create", "page.tsx");
ensureDir(join(root, "src", "app", "dashboard", plural, "create"));
const createPageContent = `"use client";

import { ${Pascal}Form } from "@/components/dashboard/${Pascal}Form";
import { CrudPageLayout } from "@/components/dashboard/crud-page-layout";
import { useCrudCreate } from "@/hooks";
import type { ${Pascal}Input } from "@/lib/validation/${singular}";

export default function ${Pascal}CreatePage() {
  const mutation = useCrudCreate<${Pascal}Input>("${plural}", {
    redirectTo: "/dashboard/${plural}",
  });

  return (
    <CrudPageLayout
      title="Create ${Pascal}"
      backHref="/dashboard/${plural}"
      error={
        mutation.error instanceof Error
          ? mutation.error.message
          : mutation.error
            ? "Failed to create ${singular}"
            : null
      }
    >
      <${Pascal}Form
        mode="create"
        onSubmit={(values) => mutation.mutate(values)}
        formLoading={mutation.isPending}
      />
    </CrudPageLayout>
  );
}
`;
writeFileSync(createPagePath, createPageContent);
console.log(`✓ Created ${createPagePath}`);

// 9. Edit page
const editPagePath = join(root, "src", "app", "dashboard", plural, "edit", "[id]", "page.tsx");
ensureDir(join(root, "src", "app", "dashboard", plural, "edit", "[id]"));
const editPageContent = `"use client";

import { useParams } from "next/navigation";
import { Button } from "@/components/ui";
import Link from "next/link";
import { ${Pascal}Form } from "@/components/dashboard/${Pascal}Form";
import { CrudPageLayout } from "@/components/dashboard/crud-page-layout";
import { useCrudSingle, useCrudUpdate } from "@/hooks";
import type { ${Pascal}, ${Pascal}Input } from "@/lib/validation/${singular}";

export default function ${Pascal}EditPage() {
  const params = useParams();
  const id = (params.id as string) ?? null;

  const { data: item, isLoading, isError } = useCrudSingle<${Pascal}>("${plural}", id);
  const mutation = useCrudUpdate<${Pascal}Input>("${plural}", id ?? "", {
    redirectTo: "/dashboard/${plural}",
  });

  if (isLoading && !item) {
    return (
      <CrudPageLayout title="Edit ${Pascal}" backHref="/dashboard/${plural}">
        <p className="text-muted-foreground">Loading...</p>
      </CrudPageLayout>
    );
  }

  if ((!item && !isLoading) || isError) {
    return (
      <CrudPageLayout title="Edit ${Pascal}" backHref="/dashboard/${plural}">
        <p className="text-muted-foreground">${Pascal} not found.</p>
        <Link href="/dashboard/${plural}">
          <Button>Back to list</Button>
        </Link>
      </CrudPageLayout>
    );
  }

  return (
    <CrudPageLayout
      title="Edit ${Pascal}"
      backHref="/dashboard/${plural}"
      error={
        mutation.error instanceof Error
          ? mutation.error.message
          : mutation.error
            ? "Failed to update ${singular}"
            : null
      }
    >
      <${Pascal}Form
        mode="edit"
        defaultValues={{
          name: item.name,
          description: item.description ?? undefined,
        }}
        onSubmit={(values) => mutation.mutate(values)}
        formLoading={mutation.isPending}
      />
    </CrudPageLayout>
  );
}
`;
writeFileSync(editPagePath, editPageContent);
console.log(`✓ Created ${editPagePath}`);

// 10. Nav config - add entry
const navPath = join(root, "src", "config", "nav.ts");
let navContent = readFileSync(navPath, "utf-8");

if (!navContent.includes(`/dashboard/${plural}`)) {
  if (!navContent.includes("Package")) {
    navContent = navContent.replace(
      "  Settings,\n} from \"lucide-react\"",
      "  Settings,\n  Package,\n} from \"lucide-react\""
    );
  }
  navContent = navContent.replace(
    '{ href: "/dashboard/settings", label: "Settings", icon: Settings },',
    `{ href: "/dashboard/${plural}", label: "${Pascal}s", icon: Package, resource: "${plural}" },\n  { href: "/dashboard/settings", label: "Settings", icon: Settings },`
  );
  writeFileSync(navPath, navContent);
}
console.log(`✓ Added nav entry for ${plural}`);

console.log("\nDone! Next steps:");
console.log("  1. Run: npx prisma generate");
console.log("  2. Run: npx prisma db push (or db:migrate)");
console.log("  3. Customize the generated files as needed");
console.log("");