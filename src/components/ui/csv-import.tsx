"use client";

import { useState } from "react";
import { Check, Download } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { explainError } from "@/lib/browser-errors";
import { downloadCsv, parseCsv } from "@/lib/csv";
import { isAccepted } from "@/lib/files";
import type { ActionResult } from "@/lib/forms";
import { Button } from "./button";
import { Callout } from "./callout";
import { FileDrop } from "./file-drop";
import { NativeSelect, NativeSelectOption } from "./native-select";
import { Stepper } from "./stepper";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

export interface ImportField {
  /** Name in the schema. */
  key: string;
  label: string;
  /** Shown in the example file. */
  example: string;
  /** Other names the column often has: "e-mail". Upper and lower case are the same. */
  aliases?: string[];
}

interface CsvImportProps<S extends z.ZodObject> {
  id: string;
  fields: ImportField[];
  /** Checks one row. Every value is text, or missing when the cell is empty: use `z.coerce.number()` for numbers. */
  schema: S;
  /** Saves the good rows, usually a server action that checks them again with the same schema. */
  onImport: (rows: z.output<S>[]) => Promise<ActionResult>;
  /** Of the example file: "customers-example.csv". */
  exampleName: string;
  maxRows?: number;
}

const steps = [{ label: "Choose a file" }, { label: "Match the columns" }, { label: "Check" }];
const MAX_SHOWN = 50;

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Excel often saves CSV in the old Windows letters instead of UTF-8. */
async function readText(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Takes rows from a CSV file in three steps, and shows what is wrong before anything is saved. */
export function CsvImport<S extends z.ZodObject>({ id, fields, schema, onImport, exampleName, maxRows = 1000 }: CsvImportProps<S>) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string>();
  const [header, setHeader] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  /** Field to the position of its column. */
  const [columns, setColumns] = useState<Record<string, number>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState<number>();

  const isRequired = (key: string) => schema.shape[key]?._zod.optin === undefined;

  async function open(file: File | undefined) {
    if (!file) return;
    setError(undefined);
    if (!isAccepted(file, ".csv")) return setError("Choose a CSV file. In Excel: Save as, then CSV.");
    const [first, ...rest] = parseCsv(await readText(file), maxRows + 2);
    if (!first || rest.length === 0) return setError("This file has no rows below the names of the columns.");
    if (rest.length > maxRows) return setError(`This file has more than ${maxRows} rows. Split it in smaller ones.`);
    setHeader(first);
    setRows(rest);
    setColumns(
      Object.fromEntries(
        fields.flatMap(({ key, label, aliases = [] }) => {
          const names = [key, label, ...aliases].map(plain);
          const position = first.findIndex((title) => names.includes(plain(title)));
          return position < 0 ? [] : [[key, position]];
        })
      )
    );
    setStep(1);
  }

  const checked = step < 2 ? [] : rows.map((row, index) => {
    const values = Object.fromEntries(fields.map(({ key }) => [key, row[columns[key]]?.trim() || undefined]));
    // Line 1 of the file has the names of the columns.
    return { line: index + 2, result: schema.safeParse(values) };
  });
  const good = checked.flatMap(({ result }) => (result.success ? [result.data] : []));
  const problems = checked.flatMap(({ line, result }) =>
    result.success
      ? []
      : result.error.issues.map(({ path, message }) => ({ line, field: fields.find(({ key }) => key === path[0])?.label ?? "", message }))
  );
  const missing = fields.filter(({ key }) => isRequired(key) && columns[key] === undefined);

  async function save() {
    setIsSaving(true);
    setError(undefined);
    try {
      const result = await onImport(good);
      if (result?.error) setError(result.error);
      else setSaved(good.length);
    } catch (failure) {
      unstable_rethrow(failure);
      setError(explainError(failure));
    } finally {
      setIsSaving(false);
    }
  }

  function restart() {
    setStep(0);
    setSaved(undefined);
    setError(undefined);
  }

  if (saved !== undefined) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border px-4 py-10 text-center">
        <Check className="size-6 text-success" aria-hidden="true" />
        <p className="font-medium" role="status">{saved} {saved === 1 ? "row" : "rows"} imported</p>
        <Button variant="outline" onClick={restart}>Import another file</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Stepper steps={steps} current={step} />
      {error && <Callout variant="destructive"><p role="alert">{error}</p></Callout>}

      {step === 0 && (
        <>
          <FileDrop id={id} accept=".csv" hint={`CSV, up to ${maxRows} rows`} onFiles={([file]) => void open(file)} />
          <Button variant="link" className="px-0" onClick={() => downloadCsv(exampleName, [fields.map(({ label }) => label), fields.map(({ example }) => example)])}>
            <Download /> Download an example
          </Button>
        </>
      )}

      {step === 1 && (
        <>
          <div className="overflow-hidden rounded-lg border border-border">
            <Table stacked>
              <TableHeader>
                <TableRow><TableHead>Field</TableHead><TableHead>Column in your file</TableHead><TableHead>First value</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {fields.map(({ key, label }) => (
                  <TableRow key={key}>
                    <TableCell label="Field" className="font-medium">
                      {label}{isRequired(key) && <span className="font-normal text-muted-foreground"> (required)</span>}
                    </TableCell>
                    <TableCell label="Column in your file">
                      <NativeSelect
                        aria-label={`Column for ${label}`}
                        value={String(columns[key] ?? "")}
                        onChange={({ target: { value } }) => {
                          const next = { ...columns };
                          if (value === "") delete next[key];
                          else next[key] = Number(value);
                          setColumns(next);
                        }}
                      >
                        <NativeSelectOption value="">Leave out</NativeSelectOption>
                        {header.map((title, position) => (
                          <NativeSelectOption key={position} value={String(position)}>{title || `Column ${position + 1}`}</NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </TableCell>
                    <TableCell label="First value" className="max-w-56 truncate text-muted-foreground">{rows[0]?.[columns[key]] || "Nothing"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {missing.length > 0 && <p className="text-muted-foreground">Still to match: {missing.map(({ label }) => label).join(", ")}.</p>}
          <div className="flex justify-between gap-2">
            <Button variant="outline" onClick={restart}>Back</Button>
            <Button disabled={missing.length > 0} onClick={() => setStep(2)}>Check {rows.length} rows</Button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <Callout variant={problems.length > 0 ? "warning" : "success"}>
            <p role="status">
              {good.length} of {rows.length} rows are ready.
              {problems.length > 0 && " The others are left out. You can also fix them in your file and choose it again."}
            </p>
          </Callout>
          {problems.length > 0 && (
            <div className="max-h-80 overflow-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow><TableHead className="w-16">Line</TableHead><TableHead>Field</TableHead><TableHead>Problem</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {problems.slice(0, MAX_SHOWN).map(({ line, field, message }, index) => (
                    <TableRow key={index}>
                      <TableCell className="tabular-nums">{line}</TableCell>
                      <TableCell>{field}</TableCell>
                      <TableCell className="whitespace-normal">{message}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {problems.length > MAX_SHOWN && <p className="px-3 py-2 text-xs text-muted-foreground">And {problems.length - MAX_SHOWN} more.</p>}
            </div>
          )}
          <div className="flex justify-between gap-2">
            <Button variant="outline" disabled={isSaving} onClick={() => setStep(1)}>Back</Button>
            <Button loading={isSaving} disabled={good.length === 0} onClick={() => void save()}>
              Import {good.length} {good.length === 1 ? "row" : "rows"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
