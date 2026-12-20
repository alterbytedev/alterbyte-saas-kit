import type { Metadata } from "next";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { CodeBlock, InlineCode } from "@/components/ui/code";
import { requireVerifiedAllPermissions } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Protected page" };

export default async function ProtectedPage() {
  // The first line of every protected page. Without the permission the user
  // is sent to /forbidden and nothing below runs.
  await requireVerifiedAllPermissions("samples:protected");

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Protected page"
        description="You can read this because your role has the permission for it."
      />
      <ContentSection
        title="How it is protected"
        description="The check runs on the server, before the page is built."
      >
        <CodeBlock title="src/app/dashboard/samples/protected/page.tsx">
          {`export default async function ProtectedPage() {
  await requireVerifiedAllPermissions("samples:protected");
  // ...
}`}
        </CodeBlock>
      </ContentSection>
      <p className="text-muted-foreground">
        To protect your own page, follow{" "}
        <InlineCode>docs/guide/roles-and-permissions.md</InlineCode>.
      </p>
    </div>
  );
}
