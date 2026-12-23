/**
 * Fails when a package has a high or critical security problem that nobody has
 * looked at: `npm run audit:check`, part of `npm run check`.
 *
 * First try to update the package. Is there no fix, and can the problem not
 * happen here? Then add it below with the reason and a date to look again.
 */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** @type {Record<string, { reason: string, until: string }>} Advisory id, reason, last day as YYYY-MM-DD. */
export const accepted = {};

/** The problems in the output of `npm audit --json` that still need a look. */
export function findOpen(report, exceptions, today) {
  const problems = new Map();
  for (const { via } of Object.values(report.vulnerabilities ?? {})) {
    for (const entry of via) {
      // Text names another package in the list, which has the problem itself.
      if (typeof entry === "string" || !["high", "critical"].includes(entry.severity)) continue;
      const id = entry.url.split("/").pop();
      if ((exceptions[id]?.until ?? "") < today) problems.set(id, `${entry.severity}  ${entry.name}: ${entry.title}\n      ${entry.url}`);
    }
  }
  return [...problems.values()];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { stdout } = spawnSync("npm", ["audit", "--json"], { encoding: "utf8" });
  let report;
  try {
    report = JSON.parse(stdout);
  } catch {
    report = {};
  }
  if (!report.vulnerabilities) {
    console.error("Could not ask npm for security problems. Is there an internet connection?");
    process.exit(1);
  }
  const open = findOpen(report, accepted, new Date().toISOString().slice(0, 10));
  if (open.length > 0) {
    console.error(`${open.length} security problem(s) to look at:\n\n  - ${open.join("\n  - ")}\n\nUpdate the package, or see scripts/audit.mjs.`);
    process.exit(1);
  }
}
