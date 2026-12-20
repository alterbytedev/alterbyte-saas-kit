import {
  Lock,
  Gauge,
  Layers,
  Users,
  Database,
  Wrench,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { GithubIcon } from "@/components/ui/github-icon";
import { siteConfig } from "@/config/site";
import {
  ActionRow,
  IconCardGrid,
  Section,
  SectionHeading,
  type IconCardItem,
} from "./Section";

const features: IconCardItem[] = [
  {
    icon: Lock,
    title: "Role-based auth",
    description:
      "Better Auth + Argon2. RBAC with a permission catalog and role-to-permission mapping (see src/lib/rbac/). Extend roles or permissions as your product grows. No plaintext passwords.",
  },
  {
    icon: Gauge,
    title: "Server-first",
    description:
      "Server Components, Server Actions, TanStack Query. Minimal client JS, fast load times, and great SEO.",
  },
  {
    icon: Layers,
    title: "CRUD patterns",
    description:
      "Prisma models, Zod validation, service layer, APIs, and dashboard pages—React Hook Form and TanStack Query included.",
  },
  {
    icon: Users,
    title: "Admin panel",
    description:
      "User management, site config (signup toggle), and role assignment. Control your app from the dashboard.",
  },
  {
    icon: Database,
    title: "Service layer",
    description:
      "Thin route handlers call Prisma-backed services—easy to test, extend, and lock down with per-user ownership when you need it.",
  },
  {
    icon: Wrench,
    title: "Testing & deploy",
    description:
      "Vitest, Playwright, and deploy guides for Vercel, Render, NeonDB. Production-ready from day one.",
  },
];

export function Features() {
  return (
    <Section id="features">
      <SectionHeading
        title="Your product, delivered."
        description="Security, speed, and scale included—so you focus on your users, not your infrastructure."
      />
      <IconCardGrid items={features} className="sm:grid-cols-2 lg:grid-cols-3" />
      <ActionRow>
        <ButtonLink
          href={siteConfig.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          size="lg"
          variant="outline"
        >
          <GithubIcon className="size-5 text-home-accent" />
          View on GitHub
        </ButtonLink>
      </ActionRow>
    </Section>
  );
}
