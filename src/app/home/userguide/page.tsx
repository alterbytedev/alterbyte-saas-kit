import React from "react";
import { readFile } from "fs/promises";
import { join } from "path";
import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/home/Header";
import { Footer } from "@/components/home/Footer";
import { DocContent } from "@/components/home/DocContent";
import { isSignupEnabled } from "@/lib/server/site-config";

export const metadata: Metadata = {
  title: "Documentation — Launchpad",
  description: "User guide for nextjs-saas-boilerplate-ts",
};

export const dynamic = "force-dynamic";

async function getDocContent(): Promise<string> {
  const filePath = join(process.cwd(), "USER_GUIDE.md");
  const content = await readFile(filePath, "utf-8");
  return content;
}

export default async function DocumentationPage() {
  const [content, signupEnabled] = await Promise.all([
    getDocContent(),
    isSignupEnabled(),
  ]);

  return (
    <div className="min-h-screen">
      <Header signupEnabled={signupEnabled} />
      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="mb-8 flex items-center gap-4">
          <Link
            href="/home"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Back to home
          </Link>
        </div>
        <DocContent content={content} />
      </main>
      <Footer signupEnabled={signupEnabled} />
    </div>
  );
}
