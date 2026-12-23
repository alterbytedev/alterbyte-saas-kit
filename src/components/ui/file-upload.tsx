"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Check, RotateCw, X } from "lucide-react";
import { formatBytes, isAccepted } from "@/lib/files";
import type { UploadOptions } from "@/lib/upload";
import { Button } from "./button";
import { FileDrop } from "./file-drop";
import { FileIcon } from "./file-icon";
import { Progress } from "./progress";

interface FileUploadProps<T> {
  id: string;
  /** What is accepted, in words: "PDF or PNG". The size limit is added. */
  hint: string;
  /** As for a file input: ".pdf,image/png". Also checked for dropped files. */
  accept?: string;
  /** In bytes. The server must check it again. */
  maxSize: number;
  /** Leave out for any number. 1 makes the box choose one file. */
  maxFiles?: number;
  /** Sends one file, usually with `uploadFile` from `@/lib/upload`. An error shows its message. */
  upload: (file: File, options: Required<UploadOptions>) => Promise<T>;
  /** The answers for the files that are on the server now. */
  onChange?: (uploaded: T[]) => void;
}

interface Item<T> {
  id: number;
  file: File;
  state: "sending" | "done" | "failed" | "refused";
  percent: number;
  error?: string;
  result?: T;
}

/**
 * Picks files and sends them at once, each with its own progress, cancel and
 * retry. For files that are sent together with a form, use `FileDrop`.
 */
export function FileUpload<T>({ id, hint, accept, maxSize, maxFiles, upload, onChange }: FileUploadProps<T>) {
  const [items, setItems] = useState<Item<T>[]>([]);
  const running = useRef(new Map<number, AbortController>());
  const nextId = useRef(0);

  const change = (itemId: number, values: Partial<Item<T>>) =>
    setItems((prev) => prev.map((item) => (item.id === itemId ? { ...item, ...values } : item)));

  const uploadedIds = items.flatMap((item) => (item.state === "done" ? item.id : [])).join();
  const tell = useEffectEvent(() => onChange?.(items.flatMap((item) => (item.state === "done" ? [item.result as T] : []))));
  useEffect(() => tell(), [uploadedIds]);

  useEffect(() => {
    const controllers = running.current;
    return () => controllers.forEach((controller) => controller.abort());
  }, []);

  async function send(itemId: number, file: File) {
    const controller = new AbortController();
    running.current.set(itemId, controller);
    change(itemId, { state: "sending", percent: 0, error: undefined });
    try {
      const result = await upload(file, {
        signal: controller.signal,
        onProgress: (percent) => change(itemId, { percent }),
      });
      change(itemId, { state: "done", percent: 100, result });
    } catch (error) {
      if (!controller.signal.aborted) {
        change(itemId, { state: "failed", error: error instanceof Error ? error.message : "The upload did not work" });
      }
    } finally {
      running.current.delete(itemId);
    }
  }

  function add(files: File[]) {
    let free = (maxFiles ?? Infinity) - items.filter(({ state }) => state !== "refused").length;
    const added = files.map((file): Item<T> => {
      const error = !isAccepted(file, accept)
        ? "This kind of file is not allowed"
        : file.size > maxSize
          ? `Larger than ${formatBytes(maxSize)}`
          : free <= 0
            ? `At most ${maxFiles} ${maxFiles === 1 ? "file" : "files"}`
            : undefined;
      if (!error) free -= 1;
      return { id: nextId.current++, file, state: error ? "refused" : "sending", percent: 0, error };
    });
    setItems((prev) => [...prev, ...added]);
    for (const item of added) if (item.state === "sending") void send(item.id, item.file);
  }

  function remove(itemId: number) {
    running.current.get(itemId)?.abort();
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  }

  return (
    <div className="space-y-3">
      <FileDrop id={id} hint={`${hint}, up to ${formatBytes(maxSize)}`} accept={accept} multiple={maxFiles !== 1} onFiles={add} />
      {items.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {items.map(({ id: itemId, file, state, percent, error }) => (
            <li key={itemId} className="flex items-center gap-3 px-3 py-2">
              <FileIcon name={file.name} type={file.type} />
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-3">
                  <span className="truncate font-medium">{file.name}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{formatBytes(file.size)}</span>
                </p>
                {state === "sending" && (
                  // Everything is sent, but the server is still busy with it.
                  <Progress hideLabel label={`Uploading ${file.name}`} value={percent < 100 ? percent : undefined} className="mt-1.5" />
                )}
                <p role={error ? "alert" : "status"} className="text-xs">
                  {error && <span className="text-destructive">{error}</span>}
                  {state === "done" && (
                    <span className="inline-flex items-center gap-1 text-success">
                      <Check className="size-3" aria-hidden="true" /> Uploaded
                    </span>
                  )}
                </p>
              </div>
              {state === "failed" && (
                <Button variant="ghost" size="icon" aria-label={`Try ${file.name} again`} onClick={() => send(itemId, file)}>
                  <RotateCw />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label={`${state === "sending" ? "Cancel" : "Remove"} ${file.name}`}
                onClick={() => remove(itemId)}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
