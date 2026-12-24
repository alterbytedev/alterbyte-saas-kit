import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { TaskBoard } from "./TaskBoard";

export const metadata: Metadata = { title: "Board" };

export default async function BoardPage() {
  await requirePageAccess("/dashboard/samples/board");

  return (
    <Page width="full" title="Board" description="Drag a card by its dots, or select the dots and use the arrow keys. A column that is too full turns red.">
      <TaskBoard />
    </Page>
  );
}
