import type { MetadataRoute } from "next";
import { env } from "@/config/env";

/** Public pages may be found; the dashboard, the API, sign-in and the surveys may not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/api", "/sso", "/survey", "/verify-email", "/reset-password", "/forgot-password"],
    },
    sitemap: `${env.APP_URL.replace(/\/$/, "")}/sitemap.xml`,
  };
}
