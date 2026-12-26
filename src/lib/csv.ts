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

/** For a file: the mark at the start makes Excel read it as UTF-8. */
export const toCsvFile = (rows: CsvValue[][]): string => `\uFEFF${toCsv(rows)}`;

/** Saves rows as a CSV file in the browser. The first row holds the headers. */
export function downloadCsv(fileName: string, rows: CsvValue[][]): void {
  const blob = new Blob([toCsvFile(rows)], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Reads CSV text, also with quoted commas and line breaks. Finds out by itself
 * whether the values are split by commas, semicolons (Excel in many countries)
 * or tabs. `maxRows` stops early, for a preview.
 */
export function parseCsv(text: string, maxRows = Infinity): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, "");
  const count = (separator: string) => firstLine.split(separator).length;
  const separator = [",", ";", "\t"].reduce((best, next) => (count(next) > count(best) ? next : best));

  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  const endRow = () => {
    row.push(value);
    // An empty line is not a row.
    if (row.length > 1 || value !== "") rows.push(row);
    row = [];
    value = "";
  };

  for (let i = 0; i < source.length && rows.length < maxRows; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') value += char;
      else if (source[i + 1] === '"') {
        value += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"' && value === "") quoted = true;
    else if (char === separator) {
      row.push(value);
      value = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      endRow();
    } else value += char;
  }
  if (rows.length < maxRows && (value !== "" || row.length > 0)) endRow();
  return rows;
}
