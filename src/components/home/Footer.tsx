import { ButtonLink } from "@/components/ui/button-link";
import { marketingNavLinks, siteConfig } from "@/config/site";
import { Container } from "./Section";

interface FooterProps {
  signupEnabled?: boolean;
}

export function Footer({ signupEnabled = true }: FooterProps) {
  const links = [
    ...marketingNavLinks,
    { href: "/home#features", label: "Why us" },
    { href: "/login", label: "Sign in" },
    ...(signupEnabled ? [{ href: "/signup", label: "Sign up" }] : []),
  ];

  return (
    <footer>
      <Container className="flex flex-col items-center justify-between gap-6 py-8 md:flex-row md:py-12">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-home-accent">
            {siteConfig.name}
          </span>{" "}
          © {new Date().getFullYear()}
        </p>
        <nav
          aria-label="Footer"
          className="flex flex-wrap justify-center gap-x-2 gap-y-1"
        >
          {links.map((link) => (
            <ButtonLink
              key={link.href}
              href={link.href}
              variant="ghost"
              className="font-normal text-muted-foreground"
            >
              {link.label}
            </ButtonLink>
          ))}
        </nav>
      </Container>
    </footer>
  );
}
