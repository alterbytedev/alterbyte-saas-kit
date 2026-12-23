import { Building2, ChevronsUpDown, FolderKanban, History, KeyRound, LayoutDashboard, Users } from "lucide-react";
import { Brand } from "@/components/layout/Brand";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Status } from "@/components/ui/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const menu = [
  { icon: LayoutDashboard, label: "Overview" },
  { icon: FolderKanban, label: "Projects", current: true },
  { icon: Users, label: "Users" },
  { icon: KeyRound, label: "Roles" },
  { icon: History, label: "Activity" },
];

const rows = [
  { name: "Warehouse move", status: "Active", tone: "success", owner: "Amara Okafor", due: "14 Mar 2027" },
  { name: "Supplier portal", status: "Active", tone: "success", owner: "Daniel Reyes", due: "2 Apr 2027" },
  { name: "Year-end audit", status: "Planned", tone: "neutral", owner: "Ingrid Solberg", due: "19 Apr 2027" },
  { name: "New price list", status: "Active", tone: "success", owner: "Kenji Mori", due: "8 Jan 2027" },
  { name: "Branch in Lisbon", status: "Planned", tone: "neutral", owner: "Laila Haddad", due: "30 May 2027" },
] as const;

/** The dashboard with sample rows, built from the real parts. Only a picture: nothing in it works. */
export function ProductPreview() {
  return (
    <figure
      role="img"
      aria-label="The dashboard: the projects of a company in a table, with a menu on the left"
      className="mt-10 overflow-hidden rounded-t-lg bg-background text-foreground sm:mt-14"
    >
      <div aria-hidden="true" inert className="flex">
        <div className="w-52 shrink-0 border-r border-border bg-sidebar max-md:hidden">
          <div className="flex h-12 items-center border-b border-border px-4">
            <Brand href="/home" />
          </div>
          <ul className="space-y-0.5 p-2">
            {menu.map(({ icon: Icon, label, current }) => (
              <li
                key={label}
                className={cn(
                  "flex h-8 items-center gap-2.5 rounded-md px-2.5 font-medium",
                  current && "bg-primary-soft text-primary"
                )}
              >
                <Icon className="size-4" />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex h-12 items-center justify-between gap-3 border-b border-border px-4">
            <span>Projects</span>
            <span className="flex items-center gap-2">
              <span className="flex h-8 items-center gap-1.5 rounded-md border border-input pr-2 pl-1 font-medium">
                <span className="flex size-5 items-center justify-center rounded bg-primary text-primary-foreground">
                  <Building2 className="size-3" />
                </span>
                Acme
                <ChevronsUpDown className="size-4 text-muted-foreground" />
              </span>
              <Avatar className="size-7">
                <AvatarFallback className="bg-accent text-xs font-medium text-foreground">AO</AvatarFallback>
              </Avatar>
            </span>
          </div>
          <div className="space-y-4 p-4 pb-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xl font-semibold tracking-tight">Projects</p>
                <p className="text-muted-foreground">Work your team is tracking.</p>
              </div>
              <span className="flex h-8 shrink-0 items-center rounded-md bg-primary px-3 font-medium text-primary-foreground">
                Add project
              </span>
            </div>
            <div className="overflow-hidden rounded-t-lg border border-b-0 border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="max-sm:hidden">Owner</TableHead>
                    <TableHead className="max-sm:hidden">Due</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.name}>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell>
                        <Status tone={row.tone}>{row.status}</Status>
                      </TableCell>
                      <TableCell className="max-sm:hidden">{row.owner}</TableCell>
                      <TableCell className="text-muted-foreground tabular-nums max-sm:hidden">{row.due}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
