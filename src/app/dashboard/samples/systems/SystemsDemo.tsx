"use client";

import { useState } from "react";
import { PackageSearch, Play } from "lucide-react";
import { TaskList } from "@/components/dashboard/tasks/TaskList";
import { ContentSection } from "@/components/layout/ContentSection";
import { Button, DescriptionList, Form, FormField, Input, SubmitButton } from "@/components/ui";
import { useBackgroundTasks, useServerAction } from "@/hooks";
import { checkStock, summarize } from "./actions";
import { amountsSchema, type Summary } from "./schema";

export function SystemsDemo() {
  const [summary, setSummary] = useState<Summary>();
  const { start, ...list } = useBackgroundTasks();
  const { run, pending } = useServerAction();

  async function submit(form: FormData) {
    const result = await summarize(form);
    if (result?.data) setSummary(result.data);
    return result;
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <ContentSection title="Quick: wait for the answer" description="The app calls Python and shows what comes back.">
          <Form schema={amountsSchema} action={submit} className="space-y-4">
            <FormField name="amounts" label="Amounts" hint="With a comma between them">
              <Input defaultValue="120, 80, 95, 300" />
            </FormField>
            <SubmitButton>Calculate</SubmitButton>
          </Form>
        </ContentSection>
        <ContentSection title="Answer of Python" description="Checked with Zod before it is used.">
          <DescriptionList
            items={[
              { label: "Amounts", value: summary?.count ?? "–" },
              { label: "Average", value: summary?.average ?? "–" },
              { label: "Median", value: summary?.median ?? "–" },
              { label: "Spread", value: summary?.spread ?? "–" },
            ]}
          />
        </ContentSection>
      </div>
      <ContentSection
        title="Long, or without being asked"
        description="A forecast takes ten seconds and tells how far it is. The stock check answers later, in the bell."
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <Button disabled={list.isBusy} onClick={() => start("sample-forecast")}><Play />Sales forecast</Button>
          <Button variant="outline" loading={pending} onClick={() => run(checkStock, "Asked. Watch the bell.")}><PackageSearch />Check the stock</Button>
        </div>
        <TaskList {...list} />
      </ContentSection>
    </>
  );
}
