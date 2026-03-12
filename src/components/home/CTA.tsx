import Link from "next/link";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

interface CTAProps {
  signupEnabled?: boolean;
}

export function CTA({ signupEnabled = true }: CTAProps) {
  return (
    <section className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Ready to build?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Join teams shipping faster with auth, dashboard, and CRUD out of the
            box.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {signupEnabled && (
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-[var(--home-accent)] hover:opacity-90 dark:bg-[var(--home-accent)]"
                )}
              >
                Create free account
              </Link>
            )}
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg", variant: signupEnabled ? "outline" : "default" })
              )}
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
