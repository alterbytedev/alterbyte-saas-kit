import {
  LayoutDashboard,
  Shield,
  Zap,
  Database,
} from "lucide-react";

const categories = [
  {
    icon: LayoutDashboard,
    title: "Dashboard",
    description:
      "Vercel-style layout with sidebar, metric cards, and activity tables. Ship a polished admin in hours.",
  },
  {
    icon: Shield,
    title: "Auth",
    description:
      "Better Auth + Argon2. Role-based access, protected routes, and session management. Secure by default.",
  },
  {
    icon: Zap,
    title: "API & CRUD",
    description:
      "Server Actions, Zod validation, React Hook Form. Full CRUD with type-safe schemas and validation.",
  },
  {
    icon: Database,
    title: "Storage",
    description:
      "Cloudflare R2 ready. File uploads, presigned URLs, and optional S3-compatible storage.",
  },
];

export function Categories() {
  return (
    <section id="categories" className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="mb-16 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Everything you need to ship
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            From auth to dashboard to file storage—production patterns, not
            placeholders.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.title}
                className="group rounded-xl border border-border bg-card p-6 transition-all hover:border-[var(--home-accent)]/30 hover:shadow-lg"
              >
                <div
                  className="mb-4 flex size-10 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--home-accent-muted)" }}
                >
                  <Icon
                    className="size-5"
                    style={{ color: "var(--home-accent)" }}
                  />
                </div>
                <h3 className="mb-2 font-semibold text-foreground">
                  {cat.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {cat.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
