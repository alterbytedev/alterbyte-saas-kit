import type { Metadata } from "next";
import { Header } from "@/components/home/Header";
import { Hero } from "@/components/home/Hero";
import { CodeShowcase } from "@/components/home/CodeShowcase";
import { Features } from "@/components/home/Features";
import { CTA } from "@/components/home/CTA";
import { Footer } from "@/components/home/Footer";
import { siteConfig } from "@/config/site";
import { isSignupEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name}: build faster, ship smarter` },
  description: siteConfig.description,
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const signupEnabled = await isSignupEnabled();

  return (
    <div className="min-h-screen">
      <Header signupEnabled={signupEnabled} />
      <main>
        <Hero signupEnabled={signupEnabled} />
        <Features />
        <CodeShowcase />
        <CTA signupEnabled={signupEnabled} />
      </main>
      <Footer signupEnabled={signupEnabled} />
    </div>
  );
}
