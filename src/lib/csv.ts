type CsvValue = string | number | null | undefined;

/** Quotes a value, and disarms text a spreadsheet would run as a formula. */
function csvCell(value: CsvValue): string {
  const text = String(value ?? "");
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(rows: CsvValue[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/** Saves rows as a CSV file in the browser. The first row holds the headers. */
export function downloadCsv(fileName: string, rows: CsvValue[][]): void {
  // The mark at the start makes Excel read the file as UTF-8.
  const blob = new Blob(["\uFEFF", toCsv(rows)], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
