import Link from "next/link";
import { buttonVariants } from "@/lib/button-variants";

interface CTAProps {
  signupEnabled?: boolean;
}

export function CTA({ signupEnabled = true }: CTAProps) {
  return (
    <section className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="rounded-2xl border border-border bg-muted/50 px-8 py-16 text-center md:px-16">
          <h2 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Ready to get started?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Join
            thousands of teams already building with us.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {signupEnabled && (
              <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                Create free account
              </Link>
            )}
            <Link
              href="/login"
              className={buttonVariants({ size: "lg", variant: signupEnabled ? "outline" : "default" })}
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
