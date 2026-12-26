import type { MetadataRoute } from "next";
import { env } from "@/config/env";

// See robots.ts.
export const dynamic = "force-dynamic";

/** The public pages of the site. Add a page here when it should be found by search engines. */
const PUBLIC_PATHS = ["/home", "/home/userguide"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.APP_URL.replace(/\/$/, "");
  return PUBLIC_PATHS.map((path) => ({ url: `${base}${path}`, changeFrequency: "weekly", priority: path === "/home" ? 1 : 0.6 }));
}
