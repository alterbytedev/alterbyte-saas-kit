import { MobileMenu } from "@/components/layout/MobileMenu";
import { ButtonLink } from "@/components/ui/button-link";
import { GithubIcon } from "@/components/ui/github-icon";
import { Link } from "@/components/ui/link";
import { marketingNavLinks, siteConfig } from "@/config/site";
import { Container } from "./Section";

interface HeaderProps {
  signupEnabled?: boolean;
}

export function Header({ signupEnabled = true }: HeaderProps) {
  const githubLink = {
    href: siteConfig.githubUrl,
    target: "_blank",
    rel: "noopener noreferrer",
    variant: "ghost",
  } as const;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          href="/home"
          className="truncate text-base font-bold text-home-accent sm:text-lg"
        >
          {siteConfig.name}
        </Link>

        <nav aria-label="Main" className="hidden items-center md:flex">
          {marketingNavLinks.map((link) => (
            <ButtonLink
              key={link.href}
              href={link.href}
              variant="ghost"
              className="text-muted-foreground"
            >
              {link.label}
            </ButtonLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            <ButtonLink {...githubLink} size="icon" aria-label="View on GitHub">
              <GithubIcon className="size-5" />
            </ButtonLink>
            <ButtonLink href="/login" variant="ghost">
              Sign in
            </ButtonLink>
          </div>
          {signupEnabled && (
            <ButtonLink href="/signup" variant="brand">
              Get started
            </ButtonLink>
          )}
          <MobileMenu title="Menu" side="right">
            <nav aria-label="Mobile" className="flex flex-1 flex-col gap-1 p-3">
              {marketingNavLinks.map((link) => (
                <ButtonLink
                  key={link.href}
                  href={link.href}
                  variant="ghost"
                  size="lg"
                  className="justify-start"
                >
                  {link.label}
                </ButtonLink>
              ))}
              <ButtonLink {...githubLink} size="lg" className="justify-start">
                <GithubIcon />
                GitHub
              </ButtonLink>
              <ButtonLink
                href="/login"
                variant="outline"
                size="lg"
                className="mt-auto"
              >
                Sign in
              </ButtonLink>
            </nav>
          </MobileMenu>
        </div>
      </Container>
    </header>
  );
}
