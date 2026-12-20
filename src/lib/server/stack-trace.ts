import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { findSource, ownPath, type PackedMaps, SOURCE_MAPS_FILE } from "@/lib/source-map-pack";

const MAX_FRAMES = 25;
const SNIPPETS = 2;
const LINES_AROUND = 4;

let maps: Promise<PackedMaps> | undefined;

/** Read once, at the first error. Empty while developing: stack traces name our files already. */
function loadMaps(): Promise<PackedMaps> {
  maps ??= readFile(join(/* turbopackIgnore: true */ process.cwd(), SOURCE_MAPS_FILE))
    .then((file) => JSON.parse(gunzipSync(file).toString()) as PackedMaps)
    .catch(() => ({ sources: {}, chunks: {} }));
  return maps;
}

export interface ReadableStack {
  stack: string;
  /** First line of our own code in the trace, as `src/file.ts:12`. */
  location?: string;
  /** Our code around the first places in the trace. */
  snippet?: string;
}

async function readSource(packed: PackedMaps, file: string): Promise<string | undefined> {
  if (packed.sources[file]) return packed.sources[file];
  if (process.env.NODE_ENV === "production" || file.includes("..")) return undefined;
  return readFile(join(/* turbopackIgnore: true */ process.cwd(), file), "utf8").catch(() => undefined);
}

function cut(source: string, line: number): string {
  const lines = source.split("\n");
  const first = Math.max(1, line - LINES_AROUND);
  return lines
    .slice(first - 1, line + LINES_AROUND)
    .map((text, index) => {
      const number = first + index;
      return `${number === line ? ">" : " "} ${String(number).padStart(4)} | ${text.slice(0, 200)}`;
    })
    .join("\n");
}

/** Turns places in built files into places in our source. */
export async function readStack(stack: string): Promise<ReadableStack> {
  const packed = await loadMaps();
  const own: { file: string; line: number }[] = [];

  const lines = stack.split("\n").slice(0, MAX_FRAMES).map((text) => {
    // "at name (file:line:column)", "at file:line:column" or "name@file:line:column"
    const place = /((?:[a-z-]+:\/\/)?[^\s()@]+):(\d+):(\d+)\)?$/i.exec(text.trim());
    if (!place) return text;
    let path = place[1];
    try {
      path = decodeURIComponent(path);
    } catch {
      // Not an encoded address: use it as it is.
    }
    const [line, column] = [Number(place[2]), Number(place[3])];

    const chunk = /(?:\.next|_next)\/((?:server|static)\/.+?)(?:\?.*)?$/.exec(path)?.[1];
    const file = ownPath(path);
    const found = (chunk && findSource(packed, chunk, line, column)) || (file && { file, line });
    if (!found) return text.replace(/(?:[a-z-]+:\/\/)?[^\s()@]*\/(node_modules|\.next|_next)\//i, "$1/");

    own.push(found);
    // Built code has one-letter names, which say nothing.
    const name = /at (?:async )?([\w$.]{3,}) \(/.exec(text)?.[1];
    return `    at ${name ? `${name} (${found.file}:${found.line})` : `${found.file}:${found.line}`}`;
  });

  const snippets: string[] = [];
  const seen = new Set<string>();
  for (const { file, line } of own) {
    if (seen.size === SNIPPETS) break;
    if (seen.has(`${file}:${line}`)) continue;
    seen.add(`${file}:${line}`);
    const source = await readSource(packed, file);
    if (source) snippets.push(`${file}\n${cut(source, line)}`);
  }

  return {
    stack: lines.join("\n"),
    location: own[0] && `${own[0].file}:${own[0].line}`,
    snippet: snippets.join("\n\n") || undefined,
  };
}
