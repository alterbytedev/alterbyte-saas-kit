import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

/** The web app manifest: what the browser shows when the site is added to the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/home",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f766e",
    icons: [{ src: "/icons/app.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
