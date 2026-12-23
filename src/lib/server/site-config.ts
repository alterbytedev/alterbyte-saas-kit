import "server-only";

import { cache } from "react";
import { prisma } from "./prisma";
import { isDuplicate } from "./prisma-errors";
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

export async function isForgotPasswordEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.forgotPasswordEnabled;
}
