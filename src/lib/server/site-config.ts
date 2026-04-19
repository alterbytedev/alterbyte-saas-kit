import "server-only";

import { cache } from "react";
import { prisma } from "./prisma";
import type { SiteConfig } from "@/lib/types";

export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  let config = await prisma.siteConfig.findFirst();

  if (!config) {
    config = await prisma.siteConfig.create({
      data: { signupEnabled: true, forgotPasswordEnabled: true },
    });
  }

  return config;
});

export async function isSignupEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.signupEnabled;
}

export async function isForgotPasswordEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.forgotPasswordEnabled;
}
