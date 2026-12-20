import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Callout } from "@/components/ui/callout";
import { InlineCode } from "@/components/ui/code";
import { Link } from "@/components/ui/link";
import { samples } from "./nav";

export const metadata: Metadata = { title: "Samples" };

export default function SamplesPage() {
  return (
    <div className="max-w-5xl space-y-4">
      <PageHeader
        title="Samples"
        description="Working examples of common business screens. Copy the one closest to what you need. All data is made up."
      />
      <ul className="divide-y divide-border rounded-lg border border-border">
        {samples.map(({ href, label, icon: Icon, about, uses }) => (
          <li
            key={href}
            className="grid gap-x-6 gap-y-1 px-4 py-3 lg:grid-cols-[11rem_1fr_1fr]"
          >
            <Link
              href={href}
              className="flex items-center gap-2 self-start font-medium text-primary hover:underline"
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {label}
            </Link>
            <p>{about}</p>
            <p className="font-mono text-xs leading-5 text-muted-foreground">
              {uses.join(", ")}
            </p>
          </li>
        ))}
      </ul>
      <Callout variant="info">
        <p>
          Ready to ship your own product? Run{" "}
          <InlineCode>npm run samples:remove</InlineCode> to delete these pages,
          their menu entries and their permission. The components stay.
        </p>
      </Callout>
    </div>
  );
}
