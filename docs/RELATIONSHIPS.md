# One-to-Many Relationship Example

This guide shows how to add a one-to-many relationship (e.g., Customer has many Orders).

> The `Customer` model shown below is part of the Example Features bundle. Run `npm run remove:examples` to delete the demo (including the Customer model) before you replace it with your own data model.

## 1. Prisma Schema

```prisma
model Customer {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  city        String
  companyName String   @map("company_name")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  orders      Order[]  // One-to-many

  @@index([createdAt])
  @@index([name])
}

model Order {
  id          String   @id @default(cuid())
  customerId  String
  total       Decimal  @db.Decimal(10, 2)
  status      String   @default("pending")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  customer Customer @relation(fields: [customerId], references: [id], onDelete: Cascade)

  @@index([customerId])
  @@index([createdAt])
}
```

## 2. Validation Schemas

```ts
// src/lib/validation/order.ts
import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const orderSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  total: z.number().min(0),
  status: z.enum(["pending", "paid", "shipped"]).default("pending"),
});

export type OrderInput = z.infer<typeof orderSchema>;
export type Order = Prisma.OrderGetPayload<{}>;
```

## 3. API with Relations

**List orders with customer:**

```ts
const orders = await prisma.order.findMany({
  include: { customer: { select: { name: true, email: true } } },
  orderBy: { createdAt: "desc" },
});
```

**Create order:**

```ts
await prisma.order.create({
  data: {
    customerId: parsed.data.customerId,
    total: parsed.data.total,
    status: parsed.data.status,
  },
});
```

## 4. Form with Customer Select

In your OrderForm, add a select that fetches customers:

```tsx
const { data: customers } = useCrudList<Customer>("customers", { pageSize: 100 });

<select {...register("customerId")}>
  <option value="">Select customer</option>
  {customers?.map((c) => (
    <option key={c.id} value={c.id}>{c.name}</option>
  ))}
</select>
```

## 5. Display Related Data in Tables

```tsx
{
  key: "customer",
  header: "Customer",
  cell: (order: OrderWithCustomer) => order.customer?.name ?? "-",
}
```

## Summary

| Step | Action |
|------|--------|
| 1 | Add relation in Prisma schema (foreign key + `@relation`) |
| 2 | Run `prisma migrate dev` |
| 3 | Create Zod schema for the new model |
| 4 | Create service + API routes |
| 5 | Use `include` or `select` to fetch related data |
| 6 | Add customer select to order form |
