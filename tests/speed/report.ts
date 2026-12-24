import { afterAll } from "vitest";

/** Prints everything that was measured, also when it is within the limits. */
export function makeReport(columns: string[]) {
  const rows: string[][] = [];
  afterAll(() => {
    const table = [columns, ...rows];
    const widths = columns.map((_, index) => Math.max(...table.map((row) => row[index].length)));
    const lines = table.map((row) => row.map((cell, index) => (index === 0 ? cell.padEnd(widths[0]) : cell.padStart(widths[index]))).join("  "));
    process.stdout.write(`\n${lines.join("\n")}\n`);
  });
  return (name: string, ...values: (number | string)[]) =>
    void rows.push([name, ...values.map((value) => (typeof value === "number" ? String(Math.round(value)) : value))]);
}
