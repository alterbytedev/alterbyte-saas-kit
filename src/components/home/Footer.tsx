import Link from "next/link";

interface FooterProps {
  signupEnabled?: boolean;
}

const footerLinks = [
  { href: "/home#categories", label: "Features" },
  { href: "/home#features", label: "Why us" },
  { href: "/home/documentation", label: "Docs" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/login", label: "Sign in" },
];

export function Footer({ signupEnabled = true }: FooterProps) {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className="font-semibold text-foreground"
              style={{ color: "var(--home-accent)" }}
            >
              Launchpad
            </span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <nav className="flex flex-wrap justify-center gap-6 md:gap-8">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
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
