// @vitest-environment jsdom
import { globSync, readFileSync } from "node:fs";
import { getSchema } from "@tiptap/core";
import { FileText } from "lucide-react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import * as ui from "@/components/ui";
import { BarChart, LineChart, Sparkline } from "@/components/ui/charts";
import { findCommands } from "@/components/ui/command-palette";
import { getTextExtensions } from "@/components/ui/editor/extensions";
import { cleanPastedHtml, hasWords, readPastedText } from "@/components/ui/editor/paste";
import { parseCsv, toCsv } from "@/lib/csv";
import { addDays } from "@/lib/dates";
import { parseForm } from "@/lib/forms";
import { moveItem } from "@/lib/reorder";
import { countWords, getPlainText, isEmptyRichText, type RichTextContent } from "@/lib/rich-text";
import { redact } from "@/lib/server/redact";
import { addMap, findSource, type PackedMaps } from "@/lib/source-map-pack";
import { readRichText, richText } from "@/lib/validation/rich-text";
import { compare, getExponent } from "../measure";

/**
 * What happens with eight times as much? Finds work that explodes with the number
 * of items (O(n²)), which is fast on the day it is written. See docs/ai/speed.md.
 */
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

/** Halfway between a list that is sorted (1.1) and every item compared with all others (2). */
const LIMIT = 1.5;

function expectToGrowEvenly(name: string, prepare: (size: number) => () => unknown) {
  let k = Infinity;
  // Again when it fails, because a computer can be busy.
  for (let attempt = 0; attempt < 3 && k > LIMIT; attempt++) k = Math.min(k, getExponent(prepare));
  expect(k, `${name} grows with n^${k.toFixed(2)}: it looks through everything again for every item. Use a Map or Set, or let a pattern start only at the beginning of a word. See docs/ai/speed.md`).toBeLessThan(LIMIT);
}

/** The input is made first, so only the function itself is measured. */
const using = <Input,>(prepare: (size: number) => Input, run: (input: Input) => unknown) => (size: number) => {
  const input = prepare(size);
  return () => run(input);
};
const many = <T,>(size: number, make: (index: number) => T): T[] => Array.from({ length: size }, (_, index) => make(index));
const repeat = (text: string) => (size: number) => text.repeat(size);
const people = (size: number) => many(size, (n) => ({ id: `u${n}`, name: `Person ${n}`, list: `l${n % 3}` }));
const article = (size: number) =>
  ({ type: "doc", content: many(size, (n) => ({ type: "paragraph", content: [{ type: "text", text: `Line ${n}`, marks: [{ type: "bold" }] }] })) }) as RichTextContent;
const schema = getSchema(getTextExtensions(""));
const nothing = () => {};

/** By the name of the function, and after a comma what is special. Also texts that someone could send on purpose. */
const FUNCTIONS: Record<string, (size: number) => () => unknown> = {
  toCsv: using((n) => many(n, (i) => [i, `a, "b" ${i}`]), toCsv),
  parseCsv: using((n) => toCsv(many(n, (i) => [i, `a, "b" ${i}`])), (text) => parseCsv(text)),
  "parseCsv, a quote that never ends": using((n) => `"${"x".repeat(n)}`, (text) => parseCsv(text)),
  moveItem: using(people, (items) =>
    moveItem(items, items.at(-1)!.id, { list: "l1", index: 1 }, { getId: ({ id }) => id, getList: ({ list }) => list, withList: (item, list) => ({ ...item, list }) })
  ),
  parseForm: using(
    (n) => many(n, String).reduce((form, value) => (form.append("numbers", value), form), new FormData()),
    (form) => parseForm(z.object({ numbers: z.array(z.number()) }), form)
  ),
  getPlainText: using(article, getPlainText),
  isEmptyRichText: using(article, isEmptyRichText),
  countWords: using(repeat("word "), countWords),
  readRichText: using(article, (content) => readRichText(content, () => true)),
  richText: using((n) => JSON.stringify(article(n)), (text) => richText({ max: Infinity }).parse(text)),
  readPastedText: using(repeat("- one\n- two\n\ntext\n"), (text) => readPastedText(text, schema, false)),
  "readPastedText, empty lines": using((n) => `${"\n ".repeat(n)}x`, (text) => readPastedText(text, schema, false)),
  cleanPastedHtml: using(repeat('<p>a <b style="font-weight:normal">b</b><img src="https://a.com/1.png">c</p>'), (html) => cleanPastedHtml(html, (address) => address)),
  "cleanPastedHtml, a list from Word": using(repeat('<p style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">1.</span>x</p>'), (html) => cleanPastedHtml(html)),
  "cleanPastedHtml, a table": using((n) => `<table>${"<tr><td>a</td><td>b</td></tr>".repeat(n)}</table>`, (html) => cleanPastedHtml(html)),
  hasWords: using(repeat("<p>a</p>"), hasWords),
  redact: using(repeat("ana@example.com signed in with password=secret; "), redact),
  "redact, one long word": using(repeat("a"), redact),
  "redact, half an address": using(repeat("a+"), redact),
  "redact, half a token": using(repeat("eyJa-"), redact),
  "redact, half a link": using((n) => `?${"a[".repeat(n)}`, redact),
  "redact, spaces": using((n) => `password ${" ".repeat(n)}`, redact),
  findCommands: using((n) => many(n, (i) => ({ id: `${i}`, label: `Page ${i}`, group: "Pages", onSelect: nothing })), (items) => findCommands(items, "page")),
  addMap: using(
    (n) => ({ sources: many(n, (i) => `src/f${i}.ts`), sourcesContent: many(n, () => "x"), mappings: `AAAA;${"ACAA;".repeat(n - 1)}` }),
    (map) => addMap({ sources: {}, chunks: {} }, "chunk", map)
  ),
  findSource: using(
    (n) => {
      const packed: PackedMaps = { sources: {}, chunks: {} };
      addMap(packed, "chunk", { sources: ["src/a.ts"], sourcesContent: ["x"], mappings: `AAAA;${"AACA;".repeat(n)}` });
      return packed;
    },
    (packed) => many(100, (i) => findSource(packed, "chunk", i + 1, 1))
  ),
};

/** Never get a long list or text, or only pass it on. */
const SMALL = [
  "apiFetch", "apiFetchList", "uploadFile", "downloadCsv", "explainError", "addBreadcrumb", "reportBrowserError", "buildErrorReport",
  "toDay", "addDays", "addMonths", "getWeeks", "formatDate", "formatDateTime", "formatAgo", "daysFromNow", "formatBytes",
  "getFileKind", "isAccepted", "fieldError", "ownPath", "getTenantWords", "cn",
  // At most 200 letters, or there is no code that large.
  "createQr",
];

const COMPONENTS: Record<string, (size: number) => ReactElement> = {
  DataTable: (n) => (
    <ui.DataTable
      columns={[{ key: "name", header: "Name", cell: ({ name }: { name: string }) => name, sortValue: ({ name }) => name }]}
      data={people(n)}
      getRowId={(row) => row.name}
      searchText={({ name }) => name}
      bulkActions={() => null}
    />
  ),
  Tree: (n) => (
    <ui.Tree
      label="Folders"
      nodes={many(n / 10, (i) => ({ id: `${i}`, label: "Folder", children: many(10, (j) => ({ id: `${i}-${j}`, label: "File" })) }))}
      defaultOpen={many(n / 10, String)}
      selectedId="nowhere"
      onSelect={nothing}
    />
  ),
  Board: (n) => (
    <ui.Board label="Work" columns={many(3, (i) => ({ id: `l${i}`, title: "Column" }))} items={people(n)} getId={({ id }) => id} getColumn={({ list }) => list} getName={({ name }) => name} onMove={nothing}>
      {({ name }) => name}
    </ui.Board>
  ),
  SortableList: (n) => (
    <ui.SortableList label="Order" items={people(n)} getId={({ id }) => id} getName={({ name }) => name} onReorder={nothing}>{({ name }) => name}</ui.SortableList>
  ),
  MonthCalendar: (n) => <ui.MonthCalendar defaultDay="2027-01-15" events={many(n, (i) => ({ id: `${i}`, title: "Visit", start: addDays("2027-01-01", i % 28) }))} />,
  Combobox: (n) => <ui.Combobox options={many(n, (i) => ({ value: `${i}`, label: "Option" }))} value={`${n - 1}`} onValueChange={nothing} />,
  MultiCombobox: (n) => <ui.MultiCombobox options={many(n, (i) => ({ value: `${i}`, label: "Option" }))} value={many(n, String)} onValueChange={nothing} />,
  Timeline: (n) => <ui.Timeline items={many(n, (i) => ({ id: `${i}`, icon: FileText, title: "Changed", time: "Now" }))} />,
  BarList: (n) => <ui.BarList items={many(n, (i) => ({ label: `${i}`, value: i }))} />,
  LineChart: (n) => <LineChart title="Orders" series={["Orders"]} data={many(n, (i) => ({ label: `${i}`, values: [i] }))} />,
  BarChart: (n) => <BarChart title="Orders" series={["Orders"]} data={many(n, (i) => ({ label: `${i}`, values: [i] }))} />,
  Sparkline: (n) => <Sparkline values={many(n, (i) => i)} />,
  Chat: (n) => <ui.Chat label="Ana" onSend={nothing} messages={many(n, (i) => ({ id: `${i}`, author: `${i % 2}`, initials: "A", text: "Hi", time: "9:00", day: `${i % 9}`, isMine: i % 2 === 0 }))} />,
  Comments: (n) => <ui.Comments onAdd={nothing} onEdit={nothing} onDelete={nothing} comments={many(n, (i) => ({ id: `${i}`, author: "Ana", initials: "A", text: "Fine", time: "9:00", isMine: true }))} />,
  NotificationMenu: (n) => <ui.NotificationMenu onRead={nothing} notifications={many(n, (i) => ({ id: `${i}`, title: "News", time: "9:00", isRead: false }))} />,
  SectionNav: (n) => <ui.SectionNav items={many(n, (i) => ({ id: `${i}`, label: "Part" }))} />,
  RichText: (n) => <ui.RichText content={article(n)} />,
};

/** Hold a handful by design, or only pass a list on to one that is measured. */
const FEW = ["Stepper", "SegmentedControl", "DonutChart", "Breadcrumbs", "ImageGallery", "CodeInput", "StatGroup", "ChartFrame", "CsvImport", "FileUpload", "FileDrop", "CommandPalette", "DataTableToolbar", "DescriptionList", "ServerTable", "Plot"];

it.each(Object.keys(FUNCTIONS))("%s", (name) => expectToGrowEvenly(name, FUNCTIONS[name]), 60_000);
it.each(Object.keys(COMPONENTS))("<%s>", (name) => expectToGrowEvenly(name, using(COMPONENTS[name], renderToStaticMarkup)), 60_000);

describe("nothing is forgotten", () => {
  const read = (pattern: string) => globSync(pattern).map((path) => readFileSync(path, "utf8")).join("\n");

  it("every shared function", () => {
    const source = read("src/lib/{*,validation/rich-text,server/redact}.ts") + read("src/components/ui/editor/paste.ts");
    const known = [...Object.keys(FUNCTIONS).map((name) => name.split(",")[0]), ...SMALL];
    const missing = [...source.matchAll(/^export (?:async )?function (\w+)/gm)].map((match) => match[1]).filter((name) => !known.includes(name));
    expect(missing, "Add it to FUNCTIONS in tests/unit/growth.test.tsx, or to SMALL when it never gets much").toEqual([]);
  });

  it("every component that takes a list", () => {
    const known = [...Object.keys(COMPONENTS), ...FEW];
    const missing = globSync("src/components/ui/{*,charts/*}.tsx").filter((path) => {
      const source = readFileSync(path, "utf8");
      const names = [...source.matchAll(/^export function (\w+)/gm)].map((match) => match[1]);
      return /^ {2}\w+\??: [^=]*\[\];$/m.test(source) && !names.some((name) => known.includes(name));
    });
    expect(missing, "Add it to COMPONENTS in tests/unit/growth.test.tsx, or to FEW when it holds a handful").toEqual([]);
  });
});

describe("the measuring itself", () => {
  const pairs = (list: number[]) => list.reduce((sum, a) => sum + list.reduce((rest, b) => rest + (a ^ b), 0), 0);

  it("tells once from all with all", () => {
    expect(getExponent(using((n) => many(n, (i) => i), (list) => list.reduce((sum, one) => sum + Math.sqrt(one), 0)))).toBeLessThan(LIMIT);
    expect(getExponent(using((n) => many(n, (i) => i), pairs))).toBeGreaterThan(LIMIT);
  });

  it("finds the faster way, and refuses a wrong answer", () => {
    const list = (n: number) => many(n, (i) => i);
    const slow = (input: number[]) => input.filter((one) => input.includes(one)).length;
    const fast = (input: number[]) => new Set(input).size;
    expect(compare(list, [slow, fast], [5000])[0].winner).toBe(1);
    expect(() => compare(list, [fast, () => 0], [10])).toThrow("different answers");
  });
});
