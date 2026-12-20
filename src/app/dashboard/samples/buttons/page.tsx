import type { Metadata } from "next";
import { ArrowRight, Download, Pencil, Plus, RefreshCw, Search, Settings, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, ButtonLink, Spinner, Tooltip } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { GroupedButtons, LoadingButtons, Toggles } from "./ButtonDemos";

export const metadata: Metadata = { title: "Buttons" };

export default async function ButtonsPage() {
  await requirePageAccess("/dashboard/samples/buttons");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Buttons"
        description="One filled button per view, for the main action. The others are outline or ghost."
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <Example title="Variants" uses="variant">
          <Button>Save changes</Button>
          <Button variant="outline">Cancel</Button>
          <Button variant="secondary">Duplicate</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="destructive">Delete</Button>
          <Button variant="link">Learn more</Button>
        </Example>
        <Example title="Sizes" uses="size">
          <Button variant="outline" size="xs">Extra small</Button>
          <Button variant="outline" size="sm">Small</Button>
          <Button variant="outline">Default</Button>
          <Button variant="outline" size="lg">Large</Button>
        </Example>
        <Example title="With an icon" uses="Button + lucide-react">
          <Button><Plus />Add user</Button>
          <Button variant="outline"><Download />Export</Button>
          <Button variant="destructive"><Trash2 />Delete</Button>
          <Button variant="outline">Next step<ArrowRight /></Button>
        </Example>
        <Example title="Icon only" uses='size="icon", Tooltip' description="Give each one a name with aria-label.">
          <Tooltip text="Search"><Button variant="outline" size="icon" aria-label="Search"><Search /></Button></Tooltip>
          <Tooltip text="Edit"><Button variant="outline" size="icon" aria-label="Edit"><Pencil /></Button></Tooltip>
          <Tooltip text="Refresh"><Button variant="ghost" size="icon" aria-label="Refresh"><RefreshCw /></Button></Tooltip>
          <Tooltip text="Settings"><Button variant="ghost" size="icon-sm" aria-label="Settings"><Settings /></Button></Tooltip>
        </Example>
        <Example title="Loading" uses="loading, Spinner" description="Press one. It stays blocked until the work is done.">
          <LoadingButtons />
          <Spinner label="Loading" />
        </Example>
        <Example title="Disabled" uses="disabled" description="Say nearby why it cannot be used yet.">
          <Button disabled>Send invoice</Button>
          <Button variant="outline" disabled>Export</Button>
          <p className="text-muted-foreground">Add a customer first.</p>
        </Example>
        <Example title="Groups and menus" uses="ButtonGroup, DropdownMenu">
          <GroupedButtons />
        </Example>
        <Example title="On or off, one of several" uses="aria-pressed, SegmentedControl">
          <Toggles />
        </Example>
        <Example title="Links that look like buttons" uses="ButtonLink" description="For going to another page. A button does something here.">
          <ButtonLink href="/dashboard/samples/forms">New project</ButtonLink>
          <ButtonLink href="/dashboard/samples" variant="outline">All samples</ButtonLink>
        </Example>
        <Example title="Full width" uses='className="w-full"' description="In narrow panels and on sign-in pages." className="max-w-72 space-y-2">
          <Button className="w-full">Sign in</Button>
          <Button className="w-full" variant="outline">Create account</Button>
        </Example>
      </div>
    </div>
  );
}
