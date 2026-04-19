import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Forbidden",
  description: "You do not have permission to access this page.",
};

export default function ForbiddenPage() {
  return (
    <section className="flex flex-col items-center justify-center min-h-screen bg-background">
      <div className="w-full max-w-md px-6 py-12 bg-card rounded-2xl shadow-lg border border-border text-center">
        <p className="text-6xl font-bold text-destructive mb-4">403</p>
        <h1 className="text-2xl font-bold tracking-tight mb-2 text-foreground">
          Access Forbidden
        </h1>
        <p className="text-muted-foreground mb-8">
          You don&apos;t have permission to view this page. Contact your
          administrator if you believe this is a mistake.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Back to Dashboard
        </Link>
      </div>
    </section>
  );
}
