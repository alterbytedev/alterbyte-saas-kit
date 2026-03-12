import Link from "next/link";
import { GithubIcon } from "@/components/ui/github-icon";
import { buttonVariants } from "@/lib/button-variants";
import { cn } from "@/lib/utils";

interface HeaderProps {
  signupEnabled?: boolean;
}

export function Header({ signupEnabled = true }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          href="/home"
          className="flex items-center gap-2 text-lg font-semibold text-foreground"
        >
          <span
            className="font-bold"
            style={{ color: "var(--home-accent)" }}
          >
            Nextjs-saas-boilerplate-ts
          </span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          <Link
            href="/home#categories"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Features
          </Link>
          <Link
            href="/home#features"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Why us
          </Link>
          <Link
            href="/home/userguide"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            User Guide Repo
          </Link>
          <Link
            href="/dashboard"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Dashboard
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="https://github.com/ramadlana/nextjs-saas-boilerplate-ts"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="View on GitHub"
          >
            <GithubIcon className="size-5" />
            <span className="text-sm font-medium">Github Repo</span>
          </Link>
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "ghost" }))}
          >
            Sign in
          </Link>
          {signupEnabled && (
            <Link
              href="/signup"
              className={cn(
                buttonVariants(),
                "bg-[var(--home-accent)] hover:opacity-90 dark:bg-[var(--home-accent)]"
              )}
            >
              Get started
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
