import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { WebVitals } from "@/components/providers/web-vitals";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { BackToTop } from "@/components/ui";
import { env } from "@/config/env";
import { siteConfig } from "@/config/site";
import "./globals.css";

// Self-hosted by Next at build time, so the browser never calls Google.
const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-plex-mono",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  openGraph: { siteName: siteConfig.name, description: siteConfig.description, type: "website" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body className="text-sm antialiased">
        <QueryProvider>{children}</QueryProvider>
        <BackToTop />
        <CookieNotice />
        <WebVitals />
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
