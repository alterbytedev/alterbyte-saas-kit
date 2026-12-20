import {
  LayoutDashboard,
  Shield,
  Zap,
  Database,
} from "lucide-react";
import {
  IconCardGrid,
  Section,
  SectionHeading,
  type IconCardItem,
} from "./Section";

const categories: IconCardItem[] = [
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
    <Section id="categories">
      <SectionHeading
        title="Everything you need to ship"
        description="From auth to dashboard to file storage—production patterns, not placeholders."
      />
      <IconCardGrid items={categories} className="sm:grid-cols-2 lg:grid-cols-4" />
    </Section>
  );
}
