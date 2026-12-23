"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronRight, Folder, FolderPlus, LayoutGrid, List, Upload } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FileIcon,
  FileUpload,
  FileViewer,
  Form,
  FormField,
  Input,
  Modal,
  ModalActions,
  NativeSelect,
  NativeSelectOption,
  SegmentedControl,
  SidePanel,
  SubmitButton,
  type DataTableColumn,
} from "@/components/ui";
import { formatBytes, getFileKind } from "@/lib/files";
import { uploadFile } from "@/lib/upload";
import { formatDate } from "@/lib/utils";
import { initial, type Entry } from "./data";

const nameSchema = z.object({ name: z.string().trim().min(1, "Enter a name").max(80, "Use at most 80 characters") });

const isFolder = (entry: Entry) => entry.src === undefined;

const columns: DataTableColumn<Entry>[] = [
  {
    key: "name",
    header: "Name",
    mobile: "title",
    // Folders stay on top.
    sortValue: (entry) => `${isFolder(entry) ? 0 : 1}${entry.name.toLowerCase()}`,
    cell: (entry) => (
      <span className="inline-flex max-w-full items-center gap-2 align-middle">
        {isFolder(entry) ? <Folder className="size-4 shrink-0 text-primary" aria-label="Folder" /> : <FileIcon name={entry.name} />}
        <span className="truncate">{entry.name}</span>
      </span>
    ),
  },
  { key: "by", header: "Changed by", mobile: "subtitle", className: "text-muted-foreground", sortValue: (entry) => entry.by, cell: (entry) => entry.by },
  { key: "changed", header: "Changed", mobile: "end-subtitle", className: "text-muted-foreground", sortValue: (entry) => entry.changed.getTime(), cell: (entry) => formatDate(entry.changed) },
  { key: "size", header: "Size", mobile: "end", className: "text-right tabular-nums", sortValue: (entry) => entry.size ?? 0, cell: (entry) => (entry.size ? formatBytes(entry.size) : "") },
];

type Dialog = { kind: "upload" | "folder" } | { kind: "delete" | "move"; ids: string[]; clear: () => void };

/** Everything stays in this browser tab. In your feature the changes are server actions. */
export function FileManager() {
  const [entries, setEntries] = useState(initial);
  const [folderId, setFolderId] = useState<string>();
  const [view, setView] = useState<"list" | "grid">("list");
  const [opened, setOpened] = useState<Entry>();
  const [dialog, setDialog] = useState<Dialog>();

  const folder = entries.find(({ id }) => id === folderId);
  const folders = entries.filter(isFolder);
  const shown = entries.filter((entry) => entry.folder === folderId);
  const close = () => setDialog(undefined);
  const open = (entry: Entry) => (isFolder(entry) ? setFolderId(entry.id) : setOpened(entry));
  const add = (entry: Omit<Entry, "id" | "changed" | "by" | "folder">) =>
    setEntries((prev) => [...prev, { ...entry, id: crypto.randomUUID(), folder: folderId, changed: new Date(), by: "You" }]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="File manager"
        description="Folders, search, preview and actions on several files at once."
        actions={
          <>
            {/* One level of folders keeps this example short. */}
            {!folder && (
              <Button variant="outline" onClick={() => setDialog({ kind: "folder" })}>
                <FolderPlus /> New folder
              </Button>
            )}
            <Button onClick={() => setDialog({ kind: "upload" })}>
              <Upload /> Upload
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Folder" className="flex min-w-0 items-center gap-1">
          {!folder && <span className="font-medium" aria-current="page">All files</span>}
          {folder && (
            <>
              <Button variant="ghost" onClick={() => setFolderId(undefined)}>All files</Button>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="truncate px-2 font-medium" aria-current="page">{folder.name}</span>
            </>
          )}
        </nav>
        <SegmentedControl
          label="View"
          value={view}
          onValueChange={setView}
          options={[
            { value: "list", label: <><List className="size-4" aria-hidden="true" /> List</> },
            { value: "grid", label: <><LayoutGrid className="size-4" aria-hidden="true" /> Grid</> },
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Folder} title="This folder is empty" description="Upload a file to see it here." />
      ) : view === "grid" ? (
        <Grid entries={shown} onOpen={open} />
      ) : (
        <DataTable
          key={folderId}
          columns={columns}
          data={shown}
          getRowId={(entry) => entry.id}
          searchText={(entry) => entry.name}
          searchPlaceholder="Search this folder"
          onRowSelect={open}
          bulkActions={(ids, clear) => (
            <>
              <Button variant="outline" disabled={ids.some((id) => folders.some((item) => item.id === id))} onClick={() => setDialog({ kind: "move", ids, clear })}>
                Move
              </Button>
              <Button variant="destructive" onClick={() => setDialog({ kind: "delete", ids, clear })}>Delete</Button>
            </>
          )}
        />
      )}

      <Modal open={opened !== undefined} onOpenChange={() => setOpened(undefined)} title={opened?.name ?? "File"} side="full">
        {opened?.src !== undefined && <FileViewer className="h-[calc(100dvh-6rem)]" name={opened.name} src={opened.src} />}
      </Modal>

      <SidePanel open={dialog?.kind === "upload"} onOpenChange={close} title={`Upload to ${folder?.name ?? "All files"}`}>
        {dialog?.kind === "upload" && (
          <FileUpload
            id="manager-upload"
            hint="PDF, PNG, JPG, WebP or CSV"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.csv"
            maxSize={4_000_000}
            upload={async (file, options) => {
              await uploadFile("/api/samples/upload", file, options);
              add({ name: file.name, src: file, size: file.size });
            }}
          />
        )}
      </SidePanel>

      <Modal open={dialog?.kind === "folder"} onOpenChange={close} title="New folder">
        <Form key={String(dialog?.kind === "folder")} schema={nameSchema} onSuccess={({ name }) => { add({ name }); close(); }} className="space-y-4">
          <FormField name="name" label="Name"><Input /></FormField>
          <ModalActions>
            <Button variant="outline" onClick={close}>Cancel</Button>
            <SubmitButton>Create folder</SubmitButton>
          </ModalActions>
        </Form>
      </Modal>

      {dialog?.kind === "move" && (
        <Modal open onOpenChange={close} title={`Move ${dialog.ids.length} ${dialog.ids.length === 1 ? "file" : "files"}`}>
          <Form
            schema={z.object({ folder: z.string() })}
            onSuccess={(data) => {
              setEntries((prev) => prev.map((entry) => (dialog.ids.includes(entry.id) ? { ...entry, folder: data.folder || undefined } : entry)));
              dialog.clear();
              close();
              toast.success("Moved");
            }}
            className="space-y-4"
          >
            <FormField name="folder" label="To">
              <NativeSelect className="w-full">
                {[{ id: "", name: "All files" }, ...folders].filter(({ id }) => id !== (folderId ?? "")).map(({ id, name }) => (
                  <NativeSelectOption key={id} value={id}>{name}</NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <ModalActions>
              <Button variant="outline" onClick={close}>Cancel</Button>
              <SubmitButton>Move</SubmitButton>
            </ModalActions>
          </Form>
        </Modal>
      )}

      <ConfirmDialog
        open={dialog?.kind === "delete"}
        onOpenChange={close}
        title="Delete"
        description={dialog?.kind === "delete" ? `Delete ${dialog.ids.length} ${dialog.ids.length === 1 ? "item" : "items"}, and everything inside folders? This cannot be undone.` : undefined}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (dialog?.kind !== "delete") return;
          setEntries((prev) => prev.filter((entry) => !dialog.ids.includes(entry.id) && !dialog.ids.includes(entry.folder ?? "")));
          dialog.clear();
          toast.success("Deleted");
        }}
      />
    </div>
  );
}

function Grid({ entries, onOpen }: { entries: Entry[]; onOpen: (entry: Entry) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {entries.map((entry) => (
        <li key={entry.id}>
          <button
            type="button"
            onClick={() => onOpen(entry)}
            className="w-full overflow-hidden rounded-lg border border-border text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="relative flex aspect-4/3 items-center justify-center bg-muted">
              {isFolder(entry) ? (
                <Folder className="size-8 text-primary" aria-label="Folder" />
              ) : typeof entry.src === "string" && getFileKind(entry.name) === "image" ? (
                <Image src={entry.src} alt="" fill unoptimized className="object-cover" />
              ) : (
                <FileIcon name={entry.name} className="size-8" />
              )}
            </span>
            <span className="block border-t border-border px-3 py-2">
              <span className="block truncate font-medium">{entry.name}</span>
              <span className="text-xs text-muted-foreground">{entry.size ? formatBytes(entry.size) : "Folder"}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
