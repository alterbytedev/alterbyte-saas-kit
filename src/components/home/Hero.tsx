import Link from "next/link";
import Image from "next/image";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";
import { ArrowRight, CheckCircle2 } from "lucide-react";

interface HeroProps {
  signupEnabled?: boolean;
}

export function Hero({ signupEnabled = true }: HeroProps) {
  return (
    <section className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 lg:items-center">
          <div className="space-y-8">
            <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
              Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris
              nisi ut aliquip ex ea commodo consequat.
            </p>
            <div className="flex flex-wrap gap-4">
              {signupEnabled && (
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ size: "lg" }), "gap-2")}
                >
                  Start free trial
                  <ArrowRight className="size-4" />
                </Link>
              )}
              <Link
                href="/login"
                className={cn(buttonVariants({ size: "lg", variant: signupEnabled ? "outline" : "default" }))}
              >
                Sign in
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-4">
              {["No credit card", "14-day trial", "Cancel anytime"].map(
                (item) => (
                  <span
                    key={item}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <CheckCircle2 className="size-4 text-primary" />
                    {item}
                  </span>
                )
              )}
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
            <Image
              src="https://picsum.photos/800/600"
              alt="Product screenshot"
              fill
              className="object-cover"
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
