import Link from "next/link";
import {
  Lock,
  Gauge,
  Layers,
  Users,
  Database,
  Wrench,
} from "lucide-react";
import { GithubIcon } from "@/components/ui/github-icon";

const features = [
  {
    icon: Lock,
    title: "Role-based auth",
    description:
      "Better Auth + Argon2. Five roles (admin, user, editor, approval1, approval2) or maybe you want create your own roles such as (supervisor,agent,etc.), protected routes, and session management. No plaintext passwords.",
  },
  {
    icon: Gauge,
    title: "Server-first",
    description:
      "Server Components, Server Actions, TanStack Query. Minimal client JS, fast load times, and great SEO.",
  },
  {
    icon: Layers,
    title: "Full CRUD out of the box",
    description:
      "Customers and Products with Zod validation, React Hook Form, and type-safe schemas. Add more via generate:resource.",
  },
  {
    icon: Users,
    title: "Admin panel",
    description:
      "User management, site config (signup toggle), and role assignment. Control your app from the dashboard.",
  },
  {
    icon: Database,
    title: "External API ready",
    description:
      "Server-side fetch from configurable REST API with optional Bearer token. Sample page and patterns included.",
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
    <section id="features" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="mb-16 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Your product, delivered.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Security, speed, and scale included—so you focus on your users, not
            your infrastructure.
          </p>
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-xl border border-border bg-card p-6 transition-colors hover:border-[var(--home-accent)]/20"
              >
                <div
                  className="mb-4 flex size-12 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--home-accent-muted)" }}
                >
                  <Icon
                    className="size-6"
                    style={{ color: "var(--home-accent)" }}
                  />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-foreground">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-16 flex justify-center">
          <Link
            href="https://github.com/ramadlana/nextjs-saas-boilerplate-ts"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-[var(--home-accent)]/30 hover:bg-[var(--home-accent-muted)]/50"
          >
            <GithubIcon className="size-5" style={{ color: "var(--home-accent)" }} />
            View on GitHub
          </Link>
        </div>
      </div>
    </section>
  );
}
