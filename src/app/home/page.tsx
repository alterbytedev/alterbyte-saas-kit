import type { Metadata } from "next";
import { Header } from "@/components/home/Header";
import { Hero } from "@/components/home/Hero";
import { Categories } from "@/components/home/Categories";
import { CodeShowcase } from "@/components/home/CodeShowcase";
import { Features } from "@/components/home/Features";
import { Benefits } from "@/components/home/Benefits";
import { CTA } from "@/components/home/CTA";
import { Footer } from "@/components/home/Footer";
import { isSignupEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: "Next SaaS - Build faster. Ship smarter.",
  description:
    "nextjs-saas-boilerplate-ts — Enterprise-grade SaaS boilerplate. Auth, dashboard, and CRUD out of the box.",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const signupEnabled = await isSignupEnabled();

  return (
    <div className="min-h-screen">
      <Header signupEnabled={signupEnabled} />
      <main>
        <Hero signupEnabled={signupEnabled} />
        <Categories />
        <CodeShowcase />
        <Features />
        <Benefits signupEnabled={signupEnabled} />
        <CTA signupEnabled={signupEnabled} />
      </main>
      <Footer signupEnabled={signupEnabled} />
    </div>
  );
}
