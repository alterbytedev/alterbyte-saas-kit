import type { Metadata } from "next";
import { CircleHelp } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Popover, Tooltip } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { CentredDialogs, EdgePanels, FilterPopover, FullScreenDialog, QuestionDialogs } from "./DialogDemos";

export const metadata: Metadata = { title: "Dialogs and panels" };

export default async function DialogsPage() {
  await requirePageAccess("/dashboard/samples/dialogs");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Dialogs and panels"
        description="All of them close with Escape and return to the button that opened them."
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <Example title="In the centre" uses="Modal size" description="For one short task. Long content scrolls and the buttons stay in view.">
          <CentredDialogs />
        </Example>
        <Example title="Full screen" uses='Modal side="full"' description="For work that needs all the room, such as writing or comparing.">
          <FullScreenDialog />
        </Example>
        <Example title="From an edge" uses="SidePanel, Modal side" description="Right for forms, left for menus, bottom for quick choices on phones.">
          <EdgePanels />
        </Example>
        <Example title="Ask first" uses="ConfirmDialog, Modal" description="Before something that cannot be undone, or for one short answer.">
          <QuestionDialogs />
        </Example>
        <Example title="Popover" uses="Popover" description="A small panel next to its button. The page stays usable.">
          <FilterPopover />
          <Popover
            trigger={<Button variant="ghost" size="icon" aria-label="About net revenue"><CircleHelp /></Button>}
            title="Net revenue"
            description="Income after refunds and discounts, before tax."
          />
        </Example>
        <Example title="Tooltip" uses="Tooltip" description="Names an icon on hover or focus. Touch screens do not show it.">
          <Tooltip text="Above"><Button variant="outline">Top</Button></Tooltip>
          <Tooltip text="On the right" side="right"><Button variant="outline">Right</Button></Tooltip>
          <Tooltip text="Below" side="bottom"><Button variant="outline">Bottom</Button></Tooltip>
          <Tooltip text="On the left" side="left"><Button variant="outline">Left</Button></Tooltip>
        </Example>
      </div>
    </div>
  );
}
