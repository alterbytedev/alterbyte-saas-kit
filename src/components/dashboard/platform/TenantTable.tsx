"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Building2 } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Form,
  FormField,
  Input,
  ModalActions,
  ServerTable,
  SidePanel,
  SubmitButton,
  type DataTableColumn,
} from "@/components/ui";
import { useRefreshList, useServerTable } from "@/hooks";
import { deleteTenant, inviteTenantAdmin } from "@/lib/server/tenant-actions";
import type { FromApi, TenantRow } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { tenantAdminSchema } from "@/lib/validation/tenant";

/** Address of the list below `/api`. */
export const TENANTS = "platform/tenants";

type Row = FromApi<TenantRow>;

const columns: DataTableColumn<Row>[] = [
  { key: "name", header: "Name", mobile: "title", sortable: true, className: "font-medium", cell: (tenant) => tenant.name },
  {
    key: "admins",
    header: "Tenant admins",
    mobile: "subtitle",
    className: "text-muted-foreground",
    cell: ({ admins, invitedAdmins }) =>
      [...admins, ...invitedAdmins.map((email) => `${email} (invited)`)].join(", ") || "None, invite one",
  },
  {
    key: "members",
    header: "People",
    mobile: "end",
    className: "text-right tabular-nums",
    cell: (tenant) => (
      <>
        {tenant.memberCount}
        <span className="sm:hidden"> {tenant.memberCount === 1 ? "person" : "people"}</span>
      </>
    ),
  },
  { key: "createdAt", header: "Created", mobile: "hidden", sortable: true, cell: (tenant) => formatDate(tenant.createdAt) },
];

export function TenantTable() {
  const list = useServerTable<Row>(TENANTS, { sort: { key: "createdAt", descending: true } });
  const refresh = useRefreshList(TENANTS);
  // The row stays set while a panel closes, so its text does not go blank.
  const [selected, setSelected] = useState<Row>();
  const [open, setOpen] = useState<"invite" | "delete">();

  const show = (tenant: Row, what: "invite" | "delete") => {
    setSelected(tenant);
    setOpen(what);
  };

  return (
    <>
      <ServerTable
        list={list}
        columns={columns}
        getRowId={(tenant) => tenant.id}
        hasSearch
        searchPlaceholder="Search tenants"
        empty={<EmptyState icon={Building2} title="No tenants yet" description="Create one and invite its first admin." />}
        actions={(tenant) => (
          <>
            <Button variant="ghost" size="sm" aria-label={`Invite an admin to ${tenant.name}`} onClick={() => show(tenant, "invite")}>
              Invite admin
            </Button>
            <Button variant="ghost" size="sm" aria-label={`Delete ${tenant.name}`} onClick={() => show(tenant, "delete")}>
              Delete
            </Button>
          </>
        )}
      />
      {selected && (
        <>
          <SidePanel
            open={open === "invite"}
            onOpenChange={() => setOpen(undefined)}
            title={`Invite an admin to ${selected.name}`}
            description="For a tenant without an admin, or one that needs another."
          >
            <Form
              key={`${selected.id}-${open}`}
              schema={tenantAdminSchema}
              action={inviteTenantAdmin.bind(null, selected.id)}
              onSuccess={({ email }) => {
                toast.success(`Invitation sent to ${email}`);
                void refresh();
                setOpen(undefined);
              }}
              className="space-y-4"
            >
              <FormField name="email" label="Email">
                <Input type="email" placeholder="name@company.com" />
              </FormField>
              <ModalActions>
                <Button variant="outline" onClick={() => setOpen(undefined)}>
                  Cancel
                </Button>
                <SubmitButton>Send invitation</SubmitButton>
              </ModalActions>
            </Form>
          </SidePanel>
          <ConfirmDialog
            open={open === "delete"}
            onOpenChange={() => setOpen(undefined)}
            title="Delete tenant"
            description={`Delete ${selected.name} and everything in it? ${selected.memberCount} ${selected.memberCount === 1 ? "person loses" : "people lose"} access at once. Their accounts stay. This cannot be undone.`}
            confirmLabel="Delete"
            variant="destructive"
            onConfirm={async () => {
              const result = await deleteTenant(selected.id);
              if (result?.error) return result;
              toast.success(`${selected.name} deleted`);
              await refresh();
            }}
          />
        </>
      )}
    </>
  );
}
