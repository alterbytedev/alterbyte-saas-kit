import type { Field, Names } from "./fields";

const MAX_COLUMNS = 6;

const indented = (items: string[], indent: string) => items.map((item) => item.replace(/^(?=.)/gm, indent)).join("\n");
const choicesOf = (names: Names, field: Field) => `${names.upper}_${field.name.replace(/([A-Z])/g, "_$1").toUpperCase()}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function page({ pascal, pascals, slug, slugs, many }: Names) {
  return `import type { Metadata } from "next";
import { Add${pascal} } from "@/components/dashboard/${slugs}/${pascal}Forms";
import { ${pascal}Table } from "@/components/dashboard/${slugs}/${pascal}Table";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { getActiveTenant } from "@/lib/server/tenant";

export const metadata: Metadata = { title: "${capital(many)}" };

export default async function ${pascals}Page() {
  const user = await requirePageAccess("/dashboard/${slugs}");
  const [tenant, permissions] = await Promise.all([getActiveTenant(user), getPermissions(user)]);
  const canEdit = permissions.includes("${slug}:edit");

  return (
    <Page
      width="full"
      title="${capital(many)}"
      description={\`The ${many} of \${tenant.name}. Everyone there sees the same list.\`}
      actions={canEdit && <Add${pascal} />}
    >
      <${pascal}Table canEdit={canEdit} />
    </Page>
  );
}
`;
}

function column(names: Names, field: Field, isTitle: boolean) {
  const { camel } = names;
  const value = `${camel}.${field.name}`;
  const cells: Record<Field["type"], string> = {
    text: field.optional ? `${value} ?? "None"` : value,
    long: value,
    whole: field.optional ? `${value} ?? "None"` : value,
    money: field.optional ? `${value} === null ? "None" : amountFormat.format(${value})` : `amountFormat.format(${value})`,
    day: field.optional ? `${value} ? formatDate(${value}) : "None"` : `formatDate(${value})`,
    yesno: `${value} ? "Yes" : "No"`,
    choice: `<Status tone="neutral">{${choicesOf(names, field)}_LABELS[${value}]}</Status>`,
  };
  const look = isTitle ? "font-medium" : field.type === "money" || field.type === "whole" ? "tabular-nums" : field.type === "choice" ? "" : "text-muted-foreground";
  return `{
  key: "${field.name}",
  header: "${field.label}",
  sortable: true,${look && `\n  className: "${look}",`}
  cell: (${camel}) => ${cells[field.type]},
},`;
}

export function table(names: Names, fields: Field[]) {
  const { pascal, camel, slug, slugs, one, many, icon } = names;
  // More does not fit on a screen. The rest is in the form.
  const always = fields.filter((field, index) => index === 0 || field.type === "choice");
  const others = fields.filter((field) => !always.includes(field) && field.type !== "long").slice(0, Math.max(0, MAX_COLUMNS - always.length));
  const shown = fields.filter((field) => always.includes(field) || others.includes(field));
  const choices = fields.filter(({ type }) => type === "choice");
  const has = (type: Field["type"]) => shown.some((field) => field.type === type);
  const imports = [...choices.flatMap((field) => [choicesOf(names, field), `${choicesOf(names, field)}_LABELS`]), `type ${pascal}Item`];
  const title = `\${${camel}.${fields[0].name}}`;
  const rowButton = (word: string, set: string, open: string) => `<Button
  variant="ghost"
  size="sm"
  aria-label={\`${word} ${title}\`}
  onClick={() => {
    ${set}(${camel});
    ${open}(true);
  }}
>
  ${word}
</Button>`;
  return `"use client";

import { useState } from "react";
import { ${icon} } from "lucide-react";
import { Button, EmptyState, ServerTable${has("choice") ? ", Status" : ""}, type DataTableColumn } from "@/components/ui";
import { useServerTable } from "@/hooks";
${has("day") ? 'import { formatDate } from "@/lib/utils";\n' : ""}import { ${imports.join(", ")} } from "@/lib/validation/${slug}";
import { Delete${pascal}Dialog, ${pascal}Panel } from "./${pascal}Forms";
${has("money") ? '\nconst amountFormat = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });\n' : ""}
/** A \`sortable\` key is one of \`${names.upper}_SORT_FIELDS\`, which the API allows. */
const columns: DataTableColumn<${pascal}Item>[] = [
${indented(shown.map((field) => column(names, field, field === fields[0])), "  ")}
];
${choices.length ? `
const filters = [
${indented(
  choices.map((field) => `{
  key: "${field.name}",
  label: "${field.label}",
  options: ${choicesOf(names, field)}.map((value) => ({ value, label: ${choicesOf(names, field)}_LABELS[value] })),
},`),
  "  "
)}
];
` : ""}
/** Search, order and paging are done by the database, so it stays fast with thousands of rows. */
export function ${pascal}Table({ canEdit }: { canEdit: boolean }) {
  const list = useServerTable<${pascal}Item>("${slugs}");
  // The row stays set while a panel closes, so its text does not go blank.
  const [editing, setEditing] = useState<${pascal}Item>();
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<${pascal}Item>();
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <ServerTable
        list={list}
        columns={columns}
        getRowId={(${camel}) => ${camel}.id}
        hasSearch
        searchPlaceholder="Search ${many}"
${choices.length ? "        filters={filters}\n" : ""}        empty={
          <EmptyState
            icon={${icon}}
            title="No ${many} yet"
            description={canEdit ? "Add the first ${one} to see it here." : "They show up here when someone adds one."}
          />
        }
        actions={
          canEdit
            ? (${camel}) => (
                <>
${indented([rowButton("Edit", "setEditing", "setEditOpen"), rowButton("Delete", "setDeleting", "setDeleteOpen")], "                  ")}
                </>
              )
            : undefined
        }
      />
      {canEdit && (
        <>
          <${pascal}Panel open={editOpen} onOpenChange={setEditOpen} ${camel}={editing} />
          <Delete${pascal}Dialog open={deleteOpen} onOpenChange={setDeleteOpen} ${camel}={deleting} />
        </>
      )}
    </>
  );
}
`;
}

function control(names: Names, field: Field) {
  const { name, label, type, optional } = field;
  const start = `${names.camel}?.${name}`;
  if (type === "yesno") return `<Choice type="checkbox" name="${name}" label="${label}" defaultChecked={${start}} />`;
  const all = choicesOf(names, field);
  const inner: Record<Exclude<Field["type"], "yesno">, string> = {
    text: `<Input defaultValue={${start}${optional ? ' ?? ""' : ""}} />`,
    long: `<Textarea rows={4} defaultValue={${start}${optional ? ' ?? ""' : ""}} />`,
    whole: `<Input inputMode="numeric" defaultValue={${start}${optional ? ' ?? ""' : ""}} />`,
    money: `<Input inputMode="decimal" defaultValue={${start}${optional ? ' ?? ""' : ""}} />`,
    day: `<DatePicker defaultValue={${start}${optional ? " ?? undefined" : ""}} />`,
    choice: `<NativeSelect defaultValue={${start} ?? "${field.choices[0]}"} className="w-full">
    {${all}.map((value) => (
      <NativeSelectOption key={value} value={value}>
        {${all}_LABELS[value]}
      </NativeSelectOption>
    ))}
  </NativeSelect>`,
  };
  return `<FormField name="${name}" label="${label}"${optional ? ' hint="Optional"' : ""}>
  ${inner[type]}
</FormField>`;
}

export function forms(names: Names, fields: Field[]) {
  const { pascal, camel, slug, slugs, one } = names;
  const has = (...types: Field["type"][]) => fields.some((field) => types.includes(field.type));
  const parts = [
    "Button", has("yesno") && "Choice", "ConfirmDialog", has("day") && "DatePicker", "Form", "FormField", "Input", "ModalActions",
    has("choice") && "NativeSelect", has("choice") && "NativeSelectOption", "SidePanel", "SubmitButton", has("long") && "Textarea",
  ].filter(Boolean);
  const fromSchema = [
    ...fields.filter(({ type }) => type === "choice").flatMap((field) => [choicesOf(names, field), `${choicesOf(names, field)}_LABELS`]),
    `${camel}Schema`, `type ${pascal}Item`,
  ];
  return `"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
${parts.map((part) => `  ${part},`).join("\n")}
} from "@/components/ui";
import { useRefreshList } from "@/hooks";
import { add${pascal}, delete${pascal}, update${pascal} } from "@/lib/server/${slug}-actions";
import { ${fromSchema.join(", ")} } from "@/lib/validation/${slug}";

interface ${pascal}PanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Left out: the panel adds a new one. */
  ${camel}?: ${pascal}Item;
}

/** Add and edit are the same form. A list mounts one panel for all its rows, not one per row. */
export function ${pascal}Panel({ open, onOpenChange, ${camel} }: ${pascal}PanelProps) {
  const refresh = useRefreshList("${slugs}");
  return (
    <SidePanel open={open} onOpenChange={onOpenChange} title={${camel} ? "Edit ${one}" : "Add ${one}"}>
      <Form
        key={\`\${open}-\${${camel}?.id}\`}
        schema={${camel}Schema}
        action={${camel} ? update${pascal}.bind(null, ${camel}.id) : add${pascal}}
        onSuccess={() => {
          toast.success(${camel} ? "${capital(one)} saved" : "${capital(one)} added");
          void refresh();
          onOpenChange(false);
        }}
        className="space-y-4"
      >
${indented(fields.map((field) => control(names, field)), "        ")}
        <ModalActions>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <SubmitButton>{${camel} ? "Save" : "Add ${one}"}</SubmitButton>
        </ModalActions>
      </Form>
    </SidePanel>
  );
}

export function Add${pascal}() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Add ${one}</Button>
      <${pascal}Panel open={open} onOpenChange={setOpen} />
    </>
  );
}

export function Delete${pascal}Dialog({ open, onOpenChange, ${camel} }: ${pascal}PanelProps) {
  const refresh = useRefreshList("${slugs}");
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete ${one}"
      description={\`Delete \${${camel}?.${fields[0].name} ?? ""}? This cannot be undone.\`}
      confirmLabel="Delete"
      variant="destructive"
      onConfirm={async () => {
        const result = await delete${pascal}(${camel}?.id ?? "");
        if (!result?.error) {
          toast.success("${capital(one)} deleted");
          await refresh();
        }
        return result;
      }}
    />
  );
}
`;
}
