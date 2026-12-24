import type { Metadata } from "next";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { CodeBlock, InlineCode } from "@/components/ui/code";
import { requirePageAccess } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { RunButton } from "./RunButton";

export const metadata: Metadata = { title: "Protected page" };

export default async function ProtectedPage() {
  // The first line of every page. Without the permission the user is sent to
  // /forbidden and nothing below runs.
  const user = await requirePageAccess("/dashboard/samples/protected");
  const permissions = await getPermissions(user);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Protected page"
        description="You can read this because your role may open it. A super admin can change that under Roles."
      />
      <ContentSection
        title="An action with its own permission"
        description="A role can open the page without being allowed to use the button."
      >
        <RunButton allowed={permissions.includes("samples:run")} />
      </ContentSection>
      <ContentSection
        title="How it is protected"
        description="One entry in the menu lists the permissions. The page and the action each check their own."
      >
        <div className="space-y-3">
          <CodeBlock title="src/config/nav.ts">
            {`{
  href: "/dashboard/samples/protected",
  label: "Protected page",
  icon: Lock,
  permission: "samples:protected",
  from: "operator",
  actions: { "samples:run": { label: "Use the button on the protected page", from: "admin" } },
}`}
          </CodeBlock>
          <CodeBlock title="page.tsx">
            {`await requirePageAccess("/dashboard/samples/protected");`}
          </CodeBlock>
          <CodeBlock title="actions.ts">
            {`return withActionPermission(["samples:run"], async () => {
  // ...
});`}
          </CodeBlock>
        </div>
      </ContentSection>
      <p className="text-muted-foreground">
        To protect your own page, follow{" "}
        <InlineCode>docs/guide/roles-and-permissions.md</InlineCode>.
      </p>
    </div>
  );
}
