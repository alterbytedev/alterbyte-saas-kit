"use client";

import { ExternalLink, Play, TriangleAlert } from "lucide-react";
import { TaskList } from "@/components/dashboard/tasks/TaskList";
import { ContentSection } from "@/components/layout/ContentSection";
import { Button } from "@/components/ui";
import { useBackgroundTasks } from "@/hooks";

export function TaskDemo() {
  const { start, ...list } = useBackgroundTasks();
  return (
    <>
      <ContentSection title="Start a task" description="Each takes about ten seconds. Three can run at the same time.">
        <div className="flex flex-wrap gap-2">
          <Button disabled={list.isBusy} onClick={() => start("sample-report")}><Play />Monthly report</Button>
          <Button variant="outline" disabled={list.isBusy} onClick={() => start("sample-report", { breaks: true })}><TriangleAlert />One that fails halfway</Button>
          <Button variant="outline" disabled={list.isBusy} onClick={() => start("sample-export")}><ExternalLink />Work of another system</Button>
        </div>
      </ContentSection>
      <ContentSection title="Your tasks">
        <TaskList {...list} />
      </ContentSection>
    </>
  );
}
