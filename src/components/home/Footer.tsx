import { ButtonLink } from "@/components/ui/button-link";
import { marketingNavLinks, siteConfig } from "@/config/site";
import { Container } from "./Section";

interface FooterProps {
  signupEnabled?: boolean;
}

export function Footer({ signupEnabled = true }: FooterProps) {
  const links = [
    ...marketingNavLinks,
    { href: "/login", label: "Sign in" },
    ...(signupEnabled ? [{ href: "/signup", label: "Sign up" }] : []),
  ];

  return (
    <footer>
      <Container className="flex flex-col justify-between gap-3 py-6 md:flex-row md:items-center">
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} {siteConfig.name}
        </p>
        <nav
          aria-label="Footer"
          className="-mx-3 flex flex-wrap gap-y-1"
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
