import { Check, Minus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac";
import type { RoleSummary } from "@/lib/types";

/** Every permission against every role. The first column stays put while scrolling. */
export function RoleMatrix({ roles }: { roles: RoleSummary[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="sticky left-0 z-10">Permission</TableHead>
            {roles.map((role) => (
              <TableHead key={role.id}>{role.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {PERMISSIONS.map((permission) => (
            <TableRow key={permission}>
              <TableCell className="sticky left-0 z-10 bg-background font-medium max-sm:max-w-36 max-sm:whitespace-normal">
                {PERMISSION_LABELS[permission]}
              </TableCell>
              {roles.map((role) => {
                const allowed = role.permissions.includes(permission);
                const Icon = allowed ? Check : Minus;
                return (
                  <TableCell key={role.id}>
                    <Icon
                      className={
                        allowed
                          ? "size-4 text-primary"
                          : "size-4 text-muted-foreground"
                      }
                      aria-label={allowed ? "Allowed" : "Not allowed"}
                    />
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
