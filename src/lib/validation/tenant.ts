import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

/** Matches `validateCuid` in api-helpers (CUID v1 shape). */
const CUID_REGEX = /^c[a-z0-9]{24}$/i;
export const cuidSchema = z.string().regex(CUID_REGEX, "Invalid id format");

export const TENANT_ROLES = ["TENANT_ADMIN", "TENANT_MEMBER"] as const;
export type TenantRole = (typeof TENANT_ROLES)[number];
export const tenantRoleSchema = z.enum(TENANT_ROLES);

export const INVITATION_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "REVOKED",
  "EXPIRED",
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];
export const invitationStatusSchema = z.enum(INVITATION_STATUSES);

/** Normalize invite emails in APIs and forms. */
export const tenantEmailSchema = z
  .string()
  .email()
  .transform((e) => e.toLowerCase().trim());

export const createTenantSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens")
    .optional()
    .nullable(),
});

export const updateTenantSchema = createTenantSchema.partial();

export const createTenantInvitationSchema = z.object({
  tenantId: cuidSchema,
  email: tenantEmailSchema,
  role: tenantRoleSchema.optional().default("TENANT_MEMBER"),
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
export type CreateTenantInvitationInput = z.infer<typeof createTenantInvitationSchema>;

export type TenantEntity = Prisma.TenantGetPayload<Record<string, never>>;
export type TenantMembershipEntity =
  Prisma.TenantMembershipGetPayload<Record<string, never>>;
export type TenantInvitationEntity =
  Prisma.TenantInvitationGetPayload<Record<string, never>>;
