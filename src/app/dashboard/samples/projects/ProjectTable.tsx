"use client";

import { useEffect, useState } from "react";
import { FolderKanban } from "lucide-react";
import { SwitchWorkspaceButton } from "@/components/dashboard/workspace/SwitchWorkspaceButton";
import {
  Button,
  Callout,
  EmptyState,
  Input,
  Link,
  NativeSelect,
  NativeSelectOption,
  Pagination,
  Status,
  TableSkeleton,
} from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCrudList } from "@/hooks";
import { formatDate } from "@/lib/utils";
import { DeleteProjectDialog, ProjectPanel, type ProjectOwner } from "./ProjectActions";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_STATUSES,
  type ProjectListItem,
  type ProjectStatus,
} from "./schema";

const PAGE_SIZE = 10;
const SORTS = {
  newest: { label: "Newest first", sort: "createdAt", order: "desc" },
  name: { label: "Name, A to Z", sort: "name", order: "asc" },
  due: { label: "Due soonest", sort: "dueDate", order: "asc" },
} as const;

const TONES = { planned: "neutral", active: "success", done: "warning" } as const;

/** One project's state, in words as well as colour. */
export function ProjectStatusLabel({ status }: { status: ProjectStatus }) {
  return <Status tone={TONES[status]}>{PROJECT_STATUS_LABELS[status]}</Status>;
}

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
  const [page, setPage] = useState(1);
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  // The row stays set while a panel closes, so its text does not go blank.
  const [editing, setEditing] = useState<ProjectListItem>();
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<ProjectListItem>();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sortKey, setSortKey] = useState<keyof typeof SORTS>("newest");

  // Ask once the person stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(typed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const { sort, order } = SORTS[sortKey];
  const { data, total, pageCount, isLoading, isError, error } = useCrudList<ProjectListItem>(
    "samples/projects",
    { page, pageSize: PAGE_SIZE, sort, order, search, filters: { status } }
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input
          type="search"
          aria-label="Search projects"
          placeholder="Search projects"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          className="w-full sm:max-w-64"
        />
        <NativeSelect
          aria-label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {PROJECT_STATUSES.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {PROJECT_STATUS_LABELS[value]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Sort"
          value={sortKey}
          onChange={(event) => {
            setSortKey(event.target.value as keyof typeof SORTS);
            setPage(1);
          }}
        >
          {Object.entries(SORTS).map(([key, { label }]) => (
            <NativeSelectOption key={key} value={key}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {isError ? (
        <Callout variant="destructive">{error instanceof Error ? error.message : "Could not load projects."}</Callout>
      ) : isLoading ? (
        <TableSkeleton rows={PAGE_SIZE / 2} columns={4} />
      ) : data.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={search || status ? "No project matches" : "No projects in this workspace yet"}
          description={
            search || status
              ? "Try another search or status."
              : elsewhere
                ? `You are in your personal workspace. Your projects may be in ${elsewhere.name}.`
                : "Add the first one to see it here."
          }
          action={!search && !status && elsewhere && <SwitchWorkspaceButton {...elsewhere} />}
        />
      ) : (
        <Table stacked>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Due</TableHead>
              {canEdit && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((project) => (
              <TableRow key={project.id}>
                <TableCell label="Name" className="font-medium">
                  <Link href={`/dashboard/samples/projects/${project.id}`}>{project.name}</Link>
                </TableCell>
                <TableCell label="Status">
                  <ProjectStatusLabel status={project.status} />
                </TableCell>
                <TableCell label="Owner" className="text-muted-foreground">
                  {project.owner?.name ?? "None"}
                </TableCell>
                <TableCell label="Due" className="text-muted-foreground">
                  {project.dueDate ? formatDate(new Date(project.dueDate)) : "None"}
                </TableCell>
                {canEdit && (
                  <TableCell label="Actions" className="text-right">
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
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {canEdit && (
        <>
          <ProjectPanel
            open={editOpen}
            onOpenChange={setEditOpen}
            owners={owners}
            project={editing}
          />
          <DeleteProjectDialog open={deleteOpen} project={deleting} onOpenChange={setDeleteOpen} />
        </>
      )}

      {!isError && total > 0 && (
        <Pagination
          page={page}
          pageCount={pageCount}
          total={total}
          pageSize={PAGE_SIZE}
          onPrevious={() => setPage((current) => current - 1)}
          onNext={() => setPage((current) => current + 1)}
        />
      )}
    </div>
  );
}
