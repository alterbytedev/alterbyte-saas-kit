import "server-only";

import { cache } from "react";
import { prisma } from "./prisma";
import { isDuplicate } from "./prisma-errors";
import type { Tx } from "./rules";
import { getTenantWords, type TenantWords } from "@/lib/tenant-words";
import type { SiteConfig } from "@/lib/types";

/** Always the same id, so two first visits cannot make two rows. */
const ID = "site";

/** Older sites have a row with another id, or even two: the one saved last counts. Inside a change: pass its `tx`. */
export function findSiteConfig(db: Tx = prisma): Promise<SiteConfig | null> {
  return db.siteConfig.findFirst({ orderBy: { updatedAt: "desc" } });
}

async function readSiteConfig(): Promise<SiteConfig> {
  const config = await findSiteConfig();
  if (config) return config;
  return prisma.siteConfig.create({ data: { id: ID } }).catch(async (error: unknown) => {
    const made = isDuplicate(error) && (await findSiteConfig());
    if (!made) throw error;
    return made;
  });
}

export const getSiteConfig = cache(readSiteConfig);

export async function saveSiteConfig(
  data: Pick<SiteConfig, "signupEnabled" | "forgotPasswordEnabled" | "newUserRole" | "twoFactorEnabled" | "passkeyEnabled" | "paymentProvider">
): Promise<void> {
  const { id } = await readSiteConfig();
  await prisma.siteConfig.update({ where: { id }, data });
}

export async function isSignupEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.signupEnabled;
}

export async function isMultiTenant(): Promise<boolean> {
  return (await getSiteConfig()).multiTenant;
}

export async function readTenantWords(): Promise<TenantWords> {
  return getTenantWords(await isMultiTenant());
}

export async function isForgotPasswordEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.forgotPasswordEnabled;
}

/** Off unless an admin allowed it: a new second step at sign-in can only be added when this is on. */
export async function isTwoFactorAllowed(): Promise<boolean> {
  return (await getSiteConfig()).twoFactorEnabled;
}

/** Off unless an admin allowed it: passkeys can be added and used only when this is on. */
export async function isPasskeyAllowed(): Promise<boolean> {
  return (await getSiteConfig()).passkeyEnabled;
}
