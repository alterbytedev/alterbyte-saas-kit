import type { Metadata } from "next";
import { Header } from "@/components/home/Header";
import { Hero } from "@/components/home/Hero";
import { Features } from "@/components/home/Features";
import { Benefits } from "@/components/home/Benefits";
import { CTA } from "@/components/home/CTA";
import { Footer } from "@/components/home/Footer";
import { isSignupEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: "Home",
  description: "Enterprise-grade SaaS boilerplate",
};

export default async function HomePage() {
  const signupEnabled = await isSignupEnabled();

  return (
    <div className="min-h-screen">
      <Header signupEnabled={signupEnabled} />
      <main>
        <Hero signupEnabled={signupEnabled} />
        <Features />
        <Benefits />
        <CTA signupEnabled={signupEnabled} />
      </main>
      <Footer signupEnabled={signupEnabled} />
    </div>
  );
}
