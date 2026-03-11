import { prisma } from "./prisma";

export type SiteConfig = {
  id: string;
  signupEnabled: boolean;
  updatedAt: Date;
};

export async function getSiteConfig(): Promise<SiteConfig> {
  let config = await prisma.siteConfig.findFirst();

  if (!config) {
    config = await prisma.siteConfig.create({
      data: { signupEnabled: true },
    });
  }

  return config;
}

export async function isSignupEnabled(): Promise<boolean> {
  const config = await getSiteConfig();
  return config.signupEnabled;
}
