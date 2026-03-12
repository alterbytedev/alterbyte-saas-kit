import Link from "next/link";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

interface BenefitsProps {
  signupEnabled?: boolean;
}

export function Benefits({ signupEnabled = true }: BenefitsProps) {
  return (
    <section id="benefits" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="rounded-2xl border border-border bg-muted/30 px-8 py-16 md:px-16 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              Deploy once, deliver everywhere.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Push to your repo and deploy to Render, Vercel, or any Node
              host. Automatic HTTPS, previews, and zero-config setup.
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
                  Get started free
                  <ArrowRight className="size-4" />
                </Link>
              )}
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" })
                )}
              >
                View demo
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
