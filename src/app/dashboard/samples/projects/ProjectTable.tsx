"use client";

import { useState } from "react";
import { FolderKanban } from "lucide-react";
import { SwitchWorkspaceButton } from "@/components/dashboard/workspace/SwitchWorkspaceButton";
import { Button, EmptyState, Link, ServerTable, Status, type DataTableColumn } from "@/components/ui";
import { useServerTable } from "@/hooks";
import { formatDate } from "@/lib/utils";
import { DeleteProjectDialog, ProjectPanel, type ProjectOwner } from "./ProjectActions";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_STATUSES,
  type ProjectListItem,
  type ProjectStatus,
} from "./schema";

const TONES = { planned: "neutral", active: "success", done: "warning" } as const;

/** One project's state, in words as well as colour. */
export function ProjectStatusLabel({ status }: { status: ProjectStatus }) {
  return <Status tone={TONES[status]}>{PROJECT_STATUS_LABELS[status]}</Status>;
}

/** A `sortable` key is one of `PROJECT_SORT_FIELDS`, which the API allows. */
const columns: DataTableColumn<ProjectListItem>[] = [
  {
    key: "name",
    header: "Name",
    sortable: true,
    className: "font-medium",
    cell: (project) => <Link href={`/dashboard/samples/projects/${project.id}`}>{project.name}</Link>,
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    cell: (project) => <ProjectStatusLabel status={project.status} />,
  },
  {
    key: "owner",
    header: "Owner",
    className: "text-muted-foreground",
    cell: (project) => project.owner?.name ?? "None",
  },
  {
    key: "dueDate",
    header: "Due",
    sortable: true,
    className: "text-muted-foreground",
    cell: (project) => (project.dueDate ? formatDate(new Date(project.dueDate)) : "None"),
  },
];

const filters = [
  {
    key: "status",
    label: "Status",
    options: PROJECT_STATUSES.map((value) => ({ value, label: PROJECT_STATUS_LABELS[value] })),
  },
];

/** Search, filter, sort and paging are done by the API, so it stays fast with thousands of rows. */
export function ProjectTable({
  canEdit,
  owners,
  elsewhere,
}: {
  canEdit: boolean;
  owners: ProjectOwner[];
  /** The other workspace, offered when this one has nothing. */
  elsewhere?: { id: string; name: string };
}) {
  const list = useServerTable<ProjectListItem>("samples/projects", { pageSize: 10 });
  // The row stays set while a panel closes, so its text does not go blank.
  const [editing, setEditing] = useState<ProjectListItem>();
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<ProjectListItem>();
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <ServerTable
        list={list}
        columns={columns}
        getRowId={(project) => project.id}
        hasSearch
        searchPlaceholder="Search projects"
        filters={filters}
        empty={
          <EmptyState
            icon={FolderKanban}
            title="No projects in this workspace yet"
            description={
              elsewhere
                ? `You are in your personal workspace. Your projects may be in ${elsewhere.name}.`
                : "Add the first one to see it here."
            }
            action={elsewhere && <SwitchWorkspaceButton {...elsewhere} />}
          />
        }
        actions={
          canEdit
            ? (project) => (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${project.name}`}
                    onClick={() => {
                      setEditing(project);
                      setEditOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${project.name}`}
                    onClick={() => {
                      setDeleting(project);
                      setDeleteOpen(true);
                    }}
                  >
                    Delete
                  </Button>
                </>
              )
            : undefined
        }
      />
      {canEdit && (
        <>
          <ProjectPanel open={editOpen} onOpenChange={setEditOpen} owners={owners} project={editing} />
          <DeleteProjectDialog open={deleteOpen} project={deleting} onOpenChange={setDeleteOpen} />
        </>
      )}
    </>
  );
}
