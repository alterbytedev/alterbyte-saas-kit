import { expect, it } from "vitest";
import { accepted, findOpen } from "../../scripts/audit.mjs";

const problem = (id: string, severity: string) => ({ severity, name: "pkg", title: "Bad", url: `https://github.com/advisories/${id}` });
const report = {
  vulnerabilities: { pkg: { via: [problem("GHSA-1", "high"), problem("GHSA-2", "low")] }, parent: { via: ["pkg"] } },
};

it("reports high problems once, until someone accepts them for a while", () => {
  expect(findOpen(report, {}, "2027-01-10")).toHaveLength(1);
  const exception = { "GHSA-1": { reason: "Not used", until: "2027-01-10" } };
  expect(findOpen(report, exception, "2027-01-10")).toEqual([]);
  expect(findOpen(report, exception, "2027-01-11")).toHaveLength(1);
});

it("has a reason and a date for every accepted problem", () => {
  for (const { reason, until } of Object.values(accepted)) {
    expect(reason.length).toBeGreaterThan(20);
    expect(until).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }
});
