import type { Metadata } from "next";
import { ContentSection } from "@/components/layout/ContentSection";
import { Page } from "@/components/layout/Page";
import { CodeBlock, DescriptionList } from "@/components/ui";
import { automation } from "@/config/systems";
import { requirePageAccess } from "@/lib/server/auth";
import { SystemsDemo } from "./SystemsDemo";

export const metadata: Metadata = { title: "Other systems" };

const SET_UP = `# 1. Make one secret for both sides
echo "whsec_$(openssl rand -base64 32)"

# 2. In .env of this app
AUTOMATION_URL=http://localhost:8000
AUTOMATION_SECRET=whsec_...

# 3. Start Python
cd services/automation
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
AUTOMATION_SECRET=whsec_... APP_URL=http://localhost:3000 \\
  .venv/bin/uvicorn main:app --port 8000`;

export default async function SystemsPage() {
  await requirePageAccess("/dashboard/samples/systems");

  return (
    <Page title="Other systems" description="Work that Python does for this app, in the three ways that systems talk to each other.">
      {automation ? (
        <SystemsDemo />
      ) : (
        <ContentSection title="Python is not connected yet" description="Start the service in services/automation, then start this app again. On a deployed site, set both settings there.">
          <CodeBlock title="Terminal">{SET_UP}</CodeBlock>
        </ContentSection>
      )}
      <ContentSection title="Which way for what">
        <DescriptionList
          items={[
            { label: "Quick question", value: "callSystem: signed, with a time limit, and repeated when that does no harm" },
            { label: "Long work", value: "A background task. Python tells how far it is, with a token for that one task" },
            { label: "News from there", value: "A signed message to /api/webhooks/automation. Handled once, also when it is sent twice" },
          ]}
        />
      </ContentSection>
    </Page>
  );
}
