# Multi-Tenant / Ownership Scaffolding

By default, products and customers are **global**: any authenticated user can read, update, or delete any record. These models power the Example Features demo under `/dashboard/example-features`; run `npm run remove:examples` to drop them once you build your own multi-tenant data.

To add **per-user or per-tenant ownership**, follow this pattern.

## 1. Add `userId` to the Prisma Model

```prisma
model Product {
  id          String   @id @default(cuid())
  userId      String   // Add ownership
  name        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([createdAt])
  @@index([name])
}

model User {
  // ... existing fields
  products Product[]
}
```

## 2. Update the Service Layer

In `src/lib/server/services/product.service.ts`, add a `userId` filter to all queries:

```ts
export async function listProducts(
  options: ProductListOptions,
  userId: string  // Add parameter
) {
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where: { userId },
      skip: options.skip,
      take: options.take,
      orderBy: { [options.sort]: options.order },
    }),
    prisma.product.count({ where: { userId } }),
  ]);
  return { items, total };
}

export async function getProductById(id: string, userId: string) {
  return prisma.product.findFirst({
    where: { id, userId },
  });
}

export async function createProduct(data: ProductInput, userId: string) {
  return prisma.product.create({
    data: { ...data, userId },
  });
}

export async function updateProduct(id: string, data: ProductInput, userId: string) {
  return prisma.product.update({
    where: { id, userId },
    data,
  });
}

export async function deleteProduct(id: string, userId: string) {
  await prisma.product.delete({
    where: { id, userId },
  });
}
```

## 3. Update API Routes

Pass `user.id` from `requireAuth()` to each service call:

```ts
export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  const user = await requireAuth();
  // ...
  const { items, total } = await listProducts(options, user.id);
  return NextResponse.json({ data: items, total });
});
```

## 4. Update the CRUD Factory (Optional)

To make the generator support ownership, extend `createCrudService` to accept an optional `whereFilter`:

```ts
export function createCrudService<TEntity, TInput>(
  delegate: Delegate,
  allowedSortFields: readonly string[],
  getWhereFilter?: () => Record<string, unknown>
) {
  const baseWhere = getWhereFilter?.() ?? {};
  // Use baseWhere in findMany, findUnique, update, delete
}
```

## Summary

| Step | Action |
|------|--------|
| 1 | Add `userId` (or `tenantId`) to model + relation |
| 2 | Add `where: { userId }` to all service queries |
| 3 | Pass `user.id` from `requireAuth()` to services in API routes |
| 4 | Update create to include `userId` in data |

This ensures users only see and modify their own data (IDOR protection).
