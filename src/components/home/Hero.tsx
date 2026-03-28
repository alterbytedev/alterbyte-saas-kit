import Link from "next/link";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

interface HeroProps {
  signupEnabled?: boolean;
}

const socialProof = [
  { label: "Production-ready", value: "Auth + CRUD" },
  { label: "Deploy in minutes", value: "Render, Vercel" },
  { label: "Enterprise-grade", value: "Better Auth, Prisma" },
];

export function Hero({ signupEnabled = true }: HeroProps) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        className="absolute inset-0 -z-10 opacity-[0.4] dark:opacity-[0.15]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, var(--foreground) 0.5px, transparent 0)`,
          backgroundSize: "32px 32px",
        }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[var(--home-accent-muted)] via-transparent to-transparent" />
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32 lg:py-40">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl lg:leading-[1.1]">
            Build faster.
            <br />
            <span
              className="text-[var(--home-accent)]"
              style={{ color: "var(--home-accent)" }}
            >
              Ship smarter.
            </span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground md:text-xl">
            <code className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-sm">
              nextjs-saas-boilerplate-ts
            </code>{" "}
            — Enterprise-grade SaaS boilerplate. Auth, dashboard, and CRUD out
            of the box—so you focus on your product, not your stack.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            {signupEnabled && (
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-2 bg-[var(--home-accent)] hover:opacity-90 dark:bg-[var(--home-accent)]"
                )}
              >
                Start free trial
                <ArrowRight className="size-4" />
              </Link>
            )}
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ size: "lg", variant: signupEnabled ? "outline" : "default" })
              )}
            >
              Go to Dashboard
            </Link>
          </div>
          <div className="mt-16 flex flex-wrap justify-center gap-x-12 gap-y-4 border-t border-border pt-12">
            {socialProof.map((item) => (
              <div key={item.label} className="text-center">
                <div
                  className="text-sm font-semibold"
                  style={{ color: "var(--home-accent)" }}
                >
                  {item.value}
                </div>
                <div className="text-xs text-muted-foreground">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
