import Link from "next/link";
import { LayoutList, Users, Package, ExternalLink, Upload, FileText } from "lucide-react";

export const metadata = {
  title: "Example Features",
  description: "Explore the example CRUD, external data, upload, and sample pages bundled with the SaaS boilerplate.",
};

const FEATURES = [
  {
    title: "Customers",
    description: "Full CRUD flows for the Customer model, including listing, creation, and editing.",
    href: "/dashboard/example-features/customers",
    icon: Users,
  },
  {
    title: "Products",
    description: "Catalog products with list, create, and edit screens backed by Prisma services.",
    href: "/dashboard/example-features/products",
    icon: Package,
  },
  {
    title: "External Data",
    description: "Fetch data from an external API and render it via the client component example.",
    href: "/dashboard/example-features/external-data",
    icon: ExternalLink,
  },
  {
    title: "File Upload",
    description: "Demonstrates uploading files to Cloudflare R2 through a protected API route.",
    href: "/dashboard/example-features/upload",
    icon: Upload,
  },
  {
    title: "Samples",
    description: "Role-based sample pages for different user personas that highlight Nav guards.",
    href: "/dashboard/example-features/samples/any-user",
    icon: FileText,
  },
];

export default function ExampleFeaturesPage() {
  return (
    <section className="space-y-10">
      <header>
        <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          <LayoutList className="size-4" />
          Example Features
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-foreground">Sandboxed feature demos</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          These pages demonstrate ready-to-go CRUD flows, integrations, and UI patterns. They live under their own
          namespace so they can easily be removed when you build your own product. Run <strong>npm run remove:examples</strong>
          to strip them from the project once you replace them.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <Link
              key={feature.title}
              href={feature.href}
              className="group flex flex-col gap-3 rounded-2xl border border-border bg-card/50 p-6 transition hover:border-primary/70"
            >
              <div className="flex items-center gap-3 text-primary">
                <Icon className="size-6" />
                <p className="text-lg font-medium text-foreground">{feature.title}</p>
              </div>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
              <span className="text-xs font-semibold uppercase tracking-wide text-primary transition group-hover:text-primary/80">
                View feature →
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
