import type { Metadata } from "next";
import { RefineProvider } from "@/components/providers/refine-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Next.js Refine SaaS Boilerplate",
  description: "Enterprise-grade SaaS boilerplate",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <RefineProvider>{children}</RefineProvider>
      </body>
    </html>
  );
}
