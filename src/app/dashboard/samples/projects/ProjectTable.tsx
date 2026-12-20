"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Form,
  FormField,
  Input,
  ModalActions,
  SidePanel,
  SubmitButton,
  type DataTableColumn,
} from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { addProject, removeProject } from "./actions";
import type { ProjectRow } from "./project.service";
import { projectSchema } from "./schema";

export function AddProject() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Add project</Button>
      <SidePanel open={open} onOpenChange={setOpen} title="Add project">
        <Form
          key={String(open)}
          schema={projectSchema}
          action={addProject}
          onSuccess={() => {
            toast.success("Project added");
            setOpen(false);
          }}
          className="space-y-4"
        >
          <FormField name="name" label="Name">
            <Input />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton>Add project</SubmitButton>
          </ModalActions>
        </Form>
      </SidePanel>
    </>
  );
}

export function ProjectTable({ projects, canEdit }: { projects: ProjectRow[]; canEdit: boolean }) {
  const [deleting, setDeleting] = useState<ProjectRow>();

  const columns: DataTableColumn<ProjectRow>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      sortValue: (project) => project.name,
      cell: (project) => project.name,
    },
    {
      key: "created",
      header: "Created",
      mobile: "subtitle",
      sortValue: (project) => project.createdAt.getTime(),
      cell: (project) => formatDate(project.createdAt),
    },
    {
      key: "actions",
      header: "",
      mobile: "end",
      className: "text-right",
      cell: (project) =>
        canEdit && (
          <Button variant="ghost" size="sm" onClick={() => setDeleting(project)}>
            Delete
          </Button>
        ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={projects}
        getRowId={(project) => project.id}
        emptyMessage="No projects in this workspace yet."
        searchText={(project) => project.name}
        searchPlaceholder="Search projects"
      />
      <ConfirmDialog
        open={deleting !== undefined}
        onOpenChange={() => setDeleting(undefined)}
        title="Delete project"
        description={`Delete ${deleting?.name ?? ""}? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => removeProject(deleting?.id ?? "")}
      />
    </>
  );
}
