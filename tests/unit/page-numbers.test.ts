import { describe, expect, it } from "vitest";
import { getPageList } from "@/components/ui/page-numbers";

describe("getPageList", () => {
  it("shows every page when there are few", () => {
    expect(getPageList(2, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(getPageList(1, 0)).toEqual([]);
  });

  it("keeps the ends and the pages around the current one", () => {
    expect(getPageList(6, 24)).toEqual([1, null, 5, 6, 7, null, 24]);
  });

  it("has the same number of places near an end", () => {
    expect(getPageList(1, 24)).toEqual([1, 2, 3, 4, 5, null, 24]);
    expect(getPageList(4, 24)).toEqual([1, null, 3, 4, 5, null, 24]);
    expect(getPageList(24, 24)).toEqual([1, null, 20, 21, 22, 23, 24]);
  });
});
