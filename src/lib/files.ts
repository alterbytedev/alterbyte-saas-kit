export type FileKind = "image" | "pdf" | "csv" | "text" | "other";

/** "340 KB", "1.2 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 999.5 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return `${value < 9.95 ? value.toFixed(1).replace(".0", "") : Math.round(value)} ${units[unit]}`;
}

/** What a file is, for its icon and viewer. By name when the type is missing, as for many CSV files. */
export function getFileKind(name: string, type = ""): FileKind {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  if (type.startsWith("image/") || /^(png|jpe?g|webp|gif|svg|avif)$/.test(extension)) return "image";
  if (type === "application/pdf" || extension === "pdf") return "pdf";
  if (type === "text/csv" || extension === "csv") return "csv";
  if (type.startsWith("text/") || /^(txt|md|json|log)$/.test(extension)) return "text";
  return "other";
}

/** Same rules as the `accept` of a file input, which browsers do not apply to dropped files. */
export function isAccepted(file: { name: string; type: string }, accept: string | undefined): boolean {
  if (!accept) return true;
  return accept.split(",").some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (rule.startsWith(".")) return file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith("/*")) return file.type.startsWith(rule.slice(0, -1));
    return file.type === rule;
  });
}
