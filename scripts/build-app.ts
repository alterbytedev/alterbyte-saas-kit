/**
 * `next build`, then packs the source maps: `npm run build:app`.
 *
 * In production the code is minified, so an error points to a place like
 * `chunks/a1b2.js:1:6521`. The packed file lets the error log turn that into
 * `src/lib/server/auth.ts:41`. Only the server can read it: the maps for the
 * browser are deleted, so the source is never public.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { addMap, type PackedMaps, type RawMap, SOURCE_MAPS_FILE } from "../src/lib/source-map-pack";

const OUTPUT = ".next";

// Has to exist during the build, so that it ships with the server.
writeFileSync(SOURCE_MAPS_FILE, "");

const { status } = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  env: { ...process.env, SOURCE_MAPS: "1" },
});
if (status !== 0) process.exit(status ?? 1);

const packed: PackedMaps = { sources: {}, chunks: {} };
for (const folder of ["server", "static"]) {
  for (const file of readdirSync(join(OUTPUT, folder), { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".js")) continue;
    const path = join(OUTPUT, folder, file);
    // The map of a browser file has another name than the file.
    const map = /\/\/# sourceMappingURL=(\S+\.map)\s*$/.exec(readFileSync(path, "utf8"))?.[1];
    const mapPath = map && join(dirname(path), decodeURIComponent(map));
    if (!mapPath || !existsSync(mapPath)) continue;
    const chunk = relative(OUTPUT, path).replaceAll("\\", "/");
    addMap(packed, chunk, JSON.parse(readFileSync(mapPath, "utf8")) as RawMap);
  }
}
for (const file of readdirSync(join(OUTPUT, "static"), { recursive: true, encoding: "utf8" })) {
  if (file.endsWith(".map")) rmSync(join(OUTPUT, "static", file));
}

const content = gzipSync(JSON.stringify(packed));
writeFileSync(SOURCE_MAPS_FILE, content);
console.log(
  `Packed source maps of ${Object.keys(packed.sources).length} files (${Math.round(content.length / 1024)} KB).`
);
