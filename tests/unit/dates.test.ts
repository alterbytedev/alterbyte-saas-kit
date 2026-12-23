import { describe, expect, it } from "vitest";
import { addDays, addMonths, endOfMonth, formatLongDay, getWeeks, toDay, weekday } from "@/lib/dates";
import { moveItem, placeWithout } from "@/lib/reorder";

describe("days", () => {
  it("moves by days and months, over the ends of months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2027-01-15", -13)).toBe("2025-12-15");
    expect(endOfMonth("2027-04-10")).toBe("2027-04-30");
  });

  it("does not change with clocks that go forward", () => {
    // 28 March 2027 has 23 hours in much of Europe.
    expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
  });

  it("takes the day where the person is", () => {
    expect(toDay(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
    expect(toDay(new Date(2027, 0, 5, 0, 1))).toBe("2027-01-05");
  });

  it("shows whole weeks from Monday", () => {
    const weeks = getWeeks("2027-02-14");
    expect(weeks).toHaveLength(4);
    expect([weeks[0][0], weeks.at(-1)![6]]).toEqual(["2027-02-01", "2027-02-28"]);
    expect(getWeeks("2027-05-01")[0][0]).toBe("2027-04-26");
    expect(getWeeks("2027-05-01")).toHaveLength(6);
    expect(weekday("2027-01-04")).toBe(0);
    expect(formatLongDay("2027-01-04")).toBe("Monday, 4 January 2027");
  });
});

describe("moveItem", () => {
  const access = {
    getId: (item: string[]) => item[0],
    getList: (item: string[]) => item[1],
    withList: (item: string[], list: string) => [item[0], list],
  };
  const items = [["a", "x"], ["b", "x"], ["c", "y"], ["d", "x"], ["e", "y"]];
  const move = (id: string, list: string, index: number) =>
    moveItem(items, id, { list, index }, access).map((item) => item.join("")).join(" ");

  it("puts the item between the others of a list", () => {
    expect(move("a", "x", 1)).toBe("bx cy ax dx ey");
    expect(move("d", "x", 0)).toBe("dx ax bx cy ey");
    expect(move("a", "y", 1)).toBe("bx cy dx ay ey");
    expect(move("a", "y", 2)).toBe("bx cy dx ey ay");
    expect(move("a", "empty", 0)).toBe("bx cy dx ey aempty");
    expect(move("gone", "x", 0)).toBe("ax bx cy dx ey");
  });

  it("counts places without the item that moves", () => {
    expect([0, 1, 2, 3].map((index) => placeWithout(index, 1))).toEqual([0, 1, 1, 2]);
    expect(placeWithout(3, -1)).toBe(3);
  });
});
