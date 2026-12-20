import { Status } from "@/components/ui/status";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const rows = [
  { name: "Amara Okafor", role: "Administrator", verified: true, created: "2 Mar 2026" },
  { name: "Daniel Reyes", role: "Manager", verified: true, created: "18 Feb 2026" },
  { name: "Ingrid Solberg", role: "Standard User", verified: false, created: "11 Feb 2026" },
  { name: "Kenji Mori", role: "Standard User", verified: true, created: "29 Jan 2026" },
  { name: "Laila Haddad", role: "Viewer", verified: true, created: "16 Jan 2026" },
  { name: "Mateus Prado", role: "Manager", verified: true, created: "8 Jan 2026" },
];

/** The admin user list with sample rows, built from the real table components. */
export function ProductPreview() {
  return (
    <figure className="min-w-0 self-end rounded-t-lg bg-background text-foreground lg:-mr-24">
      <figcaption className="flex items-center justify-between px-4 py-3">
        <span className="text-base font-semibold">Users</span>
        <span className="text-xs text-muted-foreground">Sample data</span>
      </figcaption>
      <div className="border-t border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="max-sm:hidden">Email status</TableHead>
              <TableHead className="max-sm:hidden">Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell>{row.role}</TableCell>
                <TableCell className="max-sm:hidden">
                  <Status tone={row.verified ? "success" : "warning"}>
                    {row.verified ? "Verified" : "Pending"}
                  </Status>
                </TableCell>
                <TableCell className="max-sm:hidden">{row.created}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </figure>
  );
}
