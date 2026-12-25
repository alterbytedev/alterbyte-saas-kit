import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { CodeBlock, DescriptionList } from "@/components/ui";
import { ContentSection } from "@/components/layout/ContentSection";
import { requirePageAccess } from "@/lib/server/auth";
import { TaskDemo } from "./TaskDemo";

export const metadata: Metadata = { title: "Background tasks" };

export default async function TasksPage() {
  await requirePageAccess("/dashboard/samples/tasks");

  return (
    <Page
      title="Background tasks"
      description="Start one and go to another page. The bell tells you when it is done, failed or paused."
    >
      <TaskDemo />
      <div className="grid gap-6 lg:grid-cols-2">
        <ContentSection title="How it works">
          <DescriptionList
            items={[
              { label: "Start", value: "The API saves the task and answers at once" },
              { label: "Work", value: "One small step at a time. Each finished step is saved" },
              { label: "Progress", value: "The page asks every second while something runs" },
              { label: "Pause", value: "The step that is busy is finished first" },
              { label: "Failure", value: "Try again goes on after the last step that worked" },
            ]}
          />
        </ContentSection>
        <ContentSection title="Work of another system" description="It gets an address and a token for this one task, and calls when there is news.">
          <CodeBlock title="From the other system">{`curl https://your-app.com/api/tasks/<id>/callback \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{ "status": "running", "done": 40 }'`}</CodeBlock>
        </ContentSection>
      </div>
    </Page>
  );
}
