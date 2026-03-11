import Link from "next/link";

interface FooterProps {
  signupEnabled?: boolean;
}

export function Footer({ signupEnabled = true }: FooterProps) {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} SaaS Boilerplate. All rights reserved.
          </div>
          <nav className="flex gap-8">
            <Link
              href="/login"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            {signupEnabled && (
              <Link
                href="/signup"
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Sign up
              </Link>
            )}
          </nav>
        </div>
      </div>
    </footer>
  );
}
