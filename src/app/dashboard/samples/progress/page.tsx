import type { Metadata } from "next";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { Progress, ProgressRing } from "@/components/ui/progress";
import { Stepper } from "@/components/ui/stepper";
import { requirePageAccess } from "@/lib/server/auth";
import { LiveRun } from "./LiveRun";

export const metadata: Metadata = { title: "Steps and progress" };

const order = [
  { label: "Ordered", description: "12 Dec" },
  { label: "Packed", description: "13 Dec" },
  { label: "Shipped", description: "In transit" },
  { label: "Delivered", description: "Expected 18 Dec" },
];

const release = [
  { label: "Build", description: "Finished in 1m 12s" },
  { label: "Test", description: "66 tests passed" },
  { label: "Deploy to staging", description: "Server did not answer" },
  { label: "Deploy to production" },
];

export default async function ProgressPage() {
  await requirePageAccess("/dashboard/samples/progress");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Steps and progress"
        description="Show people where they are, what is running and what comes next."
      />
      <ContentSection
        title="Steps that follow a running job"
        description="The line fills as each step moves forward."
      >
        <LiveRun />
      </ContentSection>
      <ContentSection
        title="Step in progress, duration unknown"
        description="The line keeps moving until the next step starts."
      >
        <Stepper steps={order} current={2} status="loading" />
      </ContentSection>
      <div className="grid gap-8 md:grid-cols-2">
        <ContentSection title="Vertical steps with a failure" description="For logs and side panels.">
          <Stepper steps={release} current={2} status="error" orientation="vertical" />
        </ContentSection>
        <ContentSection title="Everything done" description="Pass the number of steps as the current one.">
          <Stepper
            steps={release.map(({ label }) => ({ label }))}
            current={release.length}
            orientation="vertical"
          />
        </ContentSection>
        <ContentSection title="Progress bars" description="With a known end, a custom text or no known end.">
          <div className="space-y-4">
            <Progress label="Uploading contracts" value={64} />
            <Progress label="Migrating records" value={30} valueText="744 of 2,480" />
            <Progress label="Preparing report" valueText="Working" />
            <Progress label="Backup" value={100} valueText="Done" tone="success" />
            <Progress label="Sync" value={48} valueText="Stopped" tone="destructive" />
          </div>
        </ContentSection>
        <ContentSection title="Rings" description="For one headline percentage each.">
          <div className="flex flex-wrap gap-8">
            {[
              { label: "Onboarding", value: 75 },
              { label: "Uptime goal", value: 98, tone: "success" as const },
              { label: "Budget used", value: 91, tone: "warning" as const },
            ].map((ring) => (
              <div key={ring.label} className="space-y-2 text-center">
                <ProgressRing {...ring} />
                <p>{ring.label}</p>
              </div>
            ))}
          </div>
        </ContentSection>
      </div>
    </div>
  );
}
