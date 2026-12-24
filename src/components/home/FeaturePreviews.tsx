import type { ReactNode } from "react";
import { Check, FolderPlus, Minus, UserMinus, UserPlus } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Status } from "@/components/ui/status";
import { Timeline } from "@/components/ui/timeline";
import type { PreviewName } from "@/config/home";

const members = [
  { initials: "AO", name: "Amara Okafor", role: "Tenant admin" },
  { initials: "DR", name: "Daniel Reyes", role: "Operator" },
  { initials: "IS", name: "Ingrid Solberg", role: "Viewer" },
];

function Members() {
  return (
    <ul className="divide-y divide-border">
      {members.map(({ initials, name, role }) => (
        <li key={name} className="flex h-12 items-center gap-3 px-4">
          <Avatar className="size-7">
            <AvatarFallback className="bg-accent text-xs font-medium text-foreground">{initials}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
          <span className="text-muted-foreground">{role}</span>
        </li>
      ))}
      <li className="flex h-12 items-center justify-between gap-3 px-4">
        <span className="truncate">kenji@example.com</span>
        <Status tone="warning">Invited</Status>
      </li>
    </ul>
  );
}

const access = [
  { page: "Projects", operator: true, viewer: true },
  { page: "Change projects", operator: true, viewer: false },
  { page: "Tenant", operator: true, viewer: true },
  { page: "Invite people", operator: false, viewer: false },
];

function Mark({ on }: { on: boolean }) {
  return on ? <Check className="mx-auto size-4 text-success" /> : <Minus className="mx-auto size-4 text-muted-foreground" />;
}

function Roles() {
  const row = "grid h-10 grid-cols-[1fr_5rem_5rem] items-center px-4";
  return (
    <div className="divide-y divide-border">
      <div className={`${row} bg-muted text-xs font-medium text-muted-foreground`}>
        <span>Page</span>
        <span className="text-center">Operator</span>
        <span className="text-center">Viewer</span>
      </div>
      {access.map(({ page, operator, viewer }) => (
        <div key={page} className={row}>
          <span className="truncate">{page}</span>
          <Mark on={operator} />
          <Mark on={viewer} />
        </div>
      ))}
    </div>
  );
}

function Activity() {
  return (
    <div className="p-4">
      <Timeline
        items={[
          { id: "1", icon: FolderPlus, title: "Daniel added the project “Supplier portal”", time: "10:42" },
          { id: "2", icon: UserPlus, title: "Amara invited kenji@example.com as Member", time: "09:15" },
          { id: "3", icon: UserMinus, title: "Amara removed lena@example.com", time: "Yesterday" },
        ]}
      />
    </div>
  );
}

function ErrorId() {
  return (
    <dl className="divide-y divide-border">
      {[
        ["Error ID", <span key="id" className="font-mono text-xs">7f3a90c2</span>],
        ["Place", <span key="place" className="font-mono text-xs">src/lib/invoice.ts:48</span>],
        ["Before it", "Opened Invoices, chose Send"],
        ["Times", "3, last at 11:08"],
      ].map(([label, value]) => (
        <div key={String(label)} className="grid h-12 grid-cols-[6rem_1fr] items-center gap-3 px-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="truncate">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const previews: Record<PreviewName, { label: string; screen: () => ReactNode }> = {
  members: { label: "Members of a tenant with their roles, and an open invitation", screen: Members },
  roles: { label: "Pages that a operator and a viewer may open", screen: Roles },
  activity: { label: "A list of recent changes in a tenant", screen: Activity },
  error: { label: "An error found by its ID, with the file and line", screen: ErrorId },
};

/** A small screen with sample data. Only a picture, so it is one image to a screen reader. */
export function FeaturePreview({ name }: { name: PreviewName }) {
  const { label, screen: Screen } = previews[name];
  return (
    <div role="img" aria-label={label} className="flex flex-1 flex-col justify-center rounded-lg bg-muted p-4 sm:p-6">
      <div aria-hidden="true" className="overflow-hidden rounded-lg border border-border bg-background">
        <Screen />
      </div>
    </div>
  );
}
