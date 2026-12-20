import { describe, expect, it } from "vitest";
import { axisTicks } from "@/components/ui/charts/plot";
import { toCsv } from "@/lib/csv";

describe("axisTicks", () => {
  it("uses round steps that reach the largest value", () => {
    expect(axisTicks(93)).toEqual([0, 25, 50, 75, 100]);
    expect(axisTicks(100)).toEqual([0, 25, 50, 75, 100]);
    expect(axisTicks(0.7)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });

  it("still gives an axis when there is nothing to show", () => {
    expect(axisTicks(0)).toEqual([0, 1]);
  });
});

describe("toCsv", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(toCsv([["a,b", 'say "hi"', "x\ny"], ["plain", 12, null]])).toBe(
      '"a,b","say ""hi""","x\ny"\r\nplain,12,'
    );
  });

  it("keeps spreadsheets from running text as a formula, but leaves numbers alone", () => {
    expect(toCsv([["=SUM(A1)", "+1", -5]])).toBe("'=SUM(A1),'+1,-5");
  });
});
