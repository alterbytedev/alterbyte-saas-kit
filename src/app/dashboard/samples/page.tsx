import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Callout } from "@/components/ui/callout";
import { InlineCode } from "@/components/ui/code";
import { Link } from "@/components/ui/link";
import { ContentSection } from "@/components/layout/ContentSection";
import { requirePageAccess } from "@/lib/server/auth";
import { projectsSample, protectedSample, sampleComponents, samplePages } from "./nav";

const groups = [
  { title: "Components", description: "The parts screens are made of.", items: sampleComponents },
  {
    title: "Pages",
    description: "Finished screens made from those parts.",
    items: [
      {
        ...projectsSample,
        about: "A complete feature: paging and search in the database, add, edit, detail page and API, with rows that belong to a workspace",
        uses: ["getActiveWorkspace", "useServerTable", "ServerTable", "Form", "parseForm"],
      },
      ...samplePages,
      {
        ...protectedSample,
        about: "A page and a button that each need their own permission",
        uses: ["requirePageAccess", "withActionPermission"],
      },
    ],
  },
];

export const metadata: Metadata = { title: "Samples" };

export default async function SamplesPage() {
  await requirePageAccess("/dashboard/samples");

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Samples"
        description="Look here before building something new. Copy what is closest to what you need. All data is made up."
      />
      {groups.map(({ title, description, items }) => (
        <ContentSection key={title} title={title} description={description}>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {items.map(({ href, label, icon: Icon, about, uses }) => (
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
        </ContentSection>
      ))}
      <Callout variant="info">
        <p>
          Ready to ship your own product? Run{" "}
          <InlineCode>npm run samples:remove</InlineCode> to delete these pages,
          their menu entries and their permissions. The components stay.
        </p>
      </Callout>
    </div>
  );
}
