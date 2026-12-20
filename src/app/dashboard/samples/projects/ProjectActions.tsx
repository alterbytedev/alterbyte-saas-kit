"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  Form,
  FormField,
  Input,
  ModalActions,
  NativeSelect,
  NativeSelectOption,
  SidePanel,
  SubmitButton,
} from "@/components/ui";
import { addProject, removeProject, updateProject } from "./actions";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_STATUSES,
  projectSchema,
  type ProjectListItem,
} from "./schema";

/** The people who can own a project: the members of the workspace. */
export interface ProjectOwner {
  id: string;
  name: string;
}

/** The list reads from the API, so it must be told that something changed. */
function useRefreshProjects() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["samples/projects"] });
    router.refresh();
  };
}

interface ProjectPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  owners: ProjectOwner[];
  /** Without a project the panel adds one. */
  project?: Pick<ProjectListItem, "id" | "name" | "status" | "dueDate" | "owner">;
}

/** Add and edit are the same form. A list mounts one panel for all its rows, not one per row. */
export function ProjectPanel({ open, onOpenChange, owners, project }: ProjectPanelProps) {
  const refresh = useRefreshProjects();
  // Someone who left the workspace is still shown, so saving does not clear them by accident.
  const options =
    project?.owner && !owners.some(({ id }) => id === project.owner?.id)
      ? [...owners, { id: project.owner.id, name: `${project.owner.name} (left)` }]
      : owners;

  return (
    <SidePanel open={open} onOpenChange={onOpenChange} title={project ? "Edit project" : "Add project"}>
      <Form
        key={`${open}-${project?.id}`}
        schema={projectSchema}
        action={project ? updateProject.bind(null, project.id) : addProject}
        onSuccess={() => {
          toast.success(project ? "Project saved" : "Project added");
          refresh();
          onOpenChange(false);
        }}
        className="space-y-4"
      >
        <FormField name="name" label="Name">
          <Input defaultValue={project?.name} />
        </FormField>
        <FormField name="status" label="Status">
          <NativeSelect defaultValue={project?.status ?? "planned"} className="w-full">
            {PROJECT_STATUSES.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {PROJECT_STATUS_LABELS[status]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <FormField name="dueDate" label="Due date" hint="Optional">
          <Input type="date" defaultValue={project?.dueDate?.slice(0, 10)} />
        </FormField>
        <FormField name="ownerId" label="Owner" hint="Optional. Members of this workspace">
          <NativeSelect defaultValue={project?.owner?.id ?? ""} className="w-full">
            <NativeSelectOption value="">No owner</NativeSelectOption>
            {options.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <ModalActions>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <SubmitButton>{project ? "Save" : "Add project"}</SubmitButton>
        </ModalActions>
      </Form>
    </SidePanel>
  );
}

export function AddProject({ owners }: { owners: ProjectOwner[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Add project</Button>
      <ProjectPanel open={open} onOpenChange={setOpen} owners={owners} />
    </>
  );
}

export function EditProject({ project, owners }: Pick<ProjectPanelProps, "project" | "owners">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Edit
      </Button>
      <ProjectPanel open={open} onOpenChange={setOpen} owners={owners} project={project} />
    </>
  );
}

interface DeleteProjectDialogProps {
  open: boolean;
  /** Stays set while the dialog closes, so its text does not go blank. */
  project: Pick<ProjectListItem, "id" | "name"> | undefined;
  onOpenChange: (open: boolean) => void;
  /** Where to go after deleting, for the detail page that no longer has a project. */
  redirectTo?: string;
}

export function DeleteProjectDialog({ open, project, onOpenChange, redirectTo }: DeleteProjectDialogProps) {
  const refresh = useRefreshProjects();
  const router = useRouter();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete project"
      description={`Delete ${project?.name ?? ""}? This cannot be undone.`}
      confirmLabel="Delete"
      variant="destructive"
      onConfirm={async () => {
        const result = await removeProject(project?.id ?? "");
        if (!result?.error) {
          toast.success("Project deleted");
          if (redirectTo) router.push(redirectTo);
          else refresh();
        }
        return result;
      }}
    />
  );
}

export function DeleteProject({
  project,
  redirectTo,
}: {
  project: Pick<ProjectListItem, "id" | "name">;
  redirectTo?: string;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button variant="destructive" onClick={() => setAsking(true)}>
        Delete
      </Button>
      <DeleteProjectDialog
        open={asking}
        project={project}
        onOpenChange={setAsking}
        redirectTo={redirectTo}
      />
    </>
  );
}
