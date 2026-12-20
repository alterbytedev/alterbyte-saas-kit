"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileDropProps {
  id: string;
  /** What is accepted, in words: "PDF or PNG, up to 10 MB". */
  hint: string;
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}

/** Choose files by clicking or dropping. Check type and size again on the server. */
export function FileDrop({ id, hint, accept, multiple, onFiles }: FileDropProps) {
  const [over, setOver] = useState(false);

  return (
    <label
      htmlFor={id}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onFiles([...event.dataTransfer.files].slice(0, multiple ? undefined : 1));
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-input px-4 py-6 text-center hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring",
        over && "border-primary bg-primary-soft"
      )}
    >
      <Upload className="size-5 text-muted-foreground" aria-hidden="true" />
      <span className="mt-2">
        <span className="font-medium text-primary">Choose a file</span> or drop it here
      </span>
      <span className="text-xs text-muted-foreground">{hint}</span>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          // Lets the same file be chosen again after it was removed.
          event.target.value = "";
        }}
      />
    </label>
  );
}
