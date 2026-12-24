import "server-only";

import { cache } from "react";
import { prisma } from "./prisma";
import { isDuplicate } from "./prisma-errors";
import { listInvitesFor } from "./services/tenant.service";
import type { SiteConfig } from "@/lib/types";

/** Always the same id, so two first visits cannot make two rows. */
const ID = "site";

/** Older sites have a row with another id, or even two: the one saved last counts. */
async function readSiteConfig(): Promise<SiteConfig> {
  const find = () => prisma.siteConfig.findFirst({ orderBy: { updatedAt: "desc" } });
  const config = await find();
  if (config) return config;
  return prisma.siteConfig.create({ data: { id: ID } }).catch(async (error: unknown) => {
    const made = isDuplicate(error) && (await find());
    if (!made) throw error;
    return made;
  });
}

export const getSiteConfig = cache(readSiteConfig);

export async function saveSiteConfig(
  data: Pick<SiteConfig, "signupEnabled" | "forgotPasswordEnabled">
): Promise<void> {
  const { id } = await readSiteConfig();
  await prisma.siteConfig.update({ where: { id }, data });
}

export async function isSignupEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.signupEnabled;
}

/** Whether this address may have an account. Someone who is invited may, also when sign-up is closed. */
export async function isSignupAllowed(email: unknown): Promise<boolean> {
  if (await isSignupEnabled()) return true;
  return typeof email === "string" && (await listInvitesFor(email.trim())).length > 0;
}

export async function isForgotPasswordEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.forgotPasswordEnabled;
}
