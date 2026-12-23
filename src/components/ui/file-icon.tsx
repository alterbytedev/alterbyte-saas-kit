import { File, FileImage, FileSpreadsheet, FileText, FileType2 } from "lucide-react";
import { getFileKind } from "@/lib/files";
import { cn } from "@/lib/utils";

const icons = { image: FileImage, pdf: FileType2, csv: FileSpreadsheet, text: FileText, other: File };

/** Icon for a file by its name. The name stands next to it, so it says nothing by itself. */
export function FileIcon({ name, type, className }: { name: string; type?: string; className?: string }) {
  const Icon = icons[getFileKind(name, type)];
  return <Icon className={cn("size-4 shrink-0 text-muted-foreground", className)} aria-hidden="true" />;
}
