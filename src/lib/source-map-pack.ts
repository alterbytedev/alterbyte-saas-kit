/**
 * A small form of source maps: for each built file, which line of our own code
 * every piece came from. Written by `scripts/build-app.ts`, read by
 * `src/lib/server/stack-trace.ts`.
 */
export const SOURCE_MAPS_FILE = "source-maps.json.gz";

export interface RawMap {
  sources?: (string | null)[];
  sourcesContent?: (string | null)[];
  mappings?: string;
  sections?: { offset: { line: number; column: number }; map: RawMap }[];
}

/** Built line and column, then the source (index, or -1 for code that is not ours) and its line. */
type Entry = [line: number, column: number, source: number, sourceLine: number];

export interface PackedMaps {
  /** Our files with their content. */
  sources: Record<string, string>;
  chunks: Record<string, { files: string[]; entries: Entry[] }>;
}

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Decodes one segment of `mappings` (base64 VLQ). */
function decode(segment: string): number[] {
  const values: number[] = [];
  let value = 0;
  let shift = 0;
  for (const character of segment) {
    const digit = DIGITS.indexOf(character);
    value += (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
    } else {
      values.push(value & 1 ? -(value >> 1) : value >> 1);
      value = 0;
      shift = 0;
    }
  }
  return values;
}

/** "src/…" for our own files, nothing for packages, framework code and generated code. */
export function ownPath(source: string | null): string | undefined {
  if (!source || source.includes("node_modules")) return undefined;
  return /(?:^|\/)(src\/(?!generated\/)[\w\-./()[\]@]+\.tsx?)$/.exec(source)?.[1];
}

export function addMap(packed: PackedMaps, chunk: string, map: RawMap): void {
  /** Each file and its place in the list. */
  const files = new Map<string, number>();
  const entries: Entry[] = [];

  for (const { offset, map: part } of map.sections ?? [{ offset: { line: 0, column: 0 }, map }]) {
    const names = (part.sources ?? []).map(ownPath);
    names.forEach((name, index) => {
      const content = part.sourcesContent?.[index];
      if (name && content) packed.sources[name] = content;
    });

    let source = 0;
    let sourceLine = 0;
    (part.mappings ?? "").split(";").forEach((segments, line) => {
      let column = line === 0 ? offset.column : 0;
      for (const segment of segments.split(",")) {
        if (!segment) continue;
        const [columnStep, sourceStep = 0, lineStep = 0] = decode(segment);
        column += columnStep ?? 0;
        source += sourceStep;
        sourceLine += lineStep;

        const name = names[source];
        let file = -1;
        if (name) {
          file = files.get(name) ?? files.size;
          files.set(name, file);
        }
        const last = entries.at(-1);
        const at = name ? sourceLine + 1 : 0;
        if (last?.[0] === offset.line + line && last[2] === file && last[3] === at) continue;
        entries.push([offset.line + line, column, file, at]);
      }
    });
  }
  if (files.size > 0) packed.chunks[chunk] = { files: [...files.keys()], entries };
}

/** Our file and line for a place in a built file. Line and column count from 1, as in a stack trace. */
export function findSource(
  packed: PackedMaps,
  chunk: string,
  line: number,
  column: number
): { file: string; line: number } | undefined {
  const map = packed.chunks[chunk];
  if (!map) return undefined;
  let low = 0;
  let high = map.entries.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    const [entryLine, entryColumn] = map.entries[middle];
    if (entryLine < line - 1 || (entryLine === line - 1 && entryColumn <= column - 1)) low = middle + 1;
    else high = middle;
  }
  const entry = map.entries[low - 1];
  const file = entry && entry[0] === line - 1 ? map.files[entry[2]] : undefined;
  return file ? { file, line: entry[3] } : undefined;
}
