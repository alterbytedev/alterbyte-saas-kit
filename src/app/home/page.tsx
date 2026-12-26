import type { Metadata } from "next";
import { Building } from "@/components/home/Building";
import { CTA } from "@/components/home/CTA";
import { Features } from "@/components/home/Features";
import { Footer } from "@/components/home/Footer";
import { Header } from "@/components/home/Header";
import { Hero } from "@/components/home/Hero";
import { Questions } from "@/components/home/Questions";
import { Start } from "@/components/home/Start";
import { Systems } from "@/components/home/Systems";
import { homeContent } from "@/config/home";
import { siteConfig } from "@/config/site";
import { isSignupEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: { absolute: homeContent.pageTitle },
  description: siteConfig.description,
};

export const dynamic = "force-dynamic";

/** The text is in `src/config/home.ts`. */
export default async function HomePage() {
  const signupEnabled = await isSignupEnabled();

  return (
    <div className="min-h-screen">
      <Header signupEnabled={signupEnabled} />
      <main>
        <Hero content={homeContent.hero} signupEnabled={signupEnabled} />
        <Features content={homeContent.features} />
        <Systems content={homeContent.systems} />
        <Building content={homeContent.building} />
        <Start content={homeContent.start} />
        <Questions content={homeContent.questions} />
        <CTA content={homeContent.closing} signupEnabled={signupEnabled} />
      </main>
      <Footer signupEnabled={signupEnabled} />
    </div>
  );
}
