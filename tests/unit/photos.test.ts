import { describe, expect, it } from "vitest";
import { PHOTO_COUNT, PHOTO_PAGE, photoPage } from "@/app/dashboard/samples/infinite/photos";

describe("photo pages", () => {
  it("gives one page and the cursor of the next", () => {
    const first = photoPage(null);
    expect(first.items).toHaveLength(PHOTO_PAGE);
    expect(first.next).toBe(String(PHOTO_PAGE));
  });

  it("ends with no next cursor", () => {
    const last = photoPage(String(PHOTO_COUNT - 3));
    expect(last.items).toHaveLength(3);
    expect(last.next).toBeNull();
  });

  it("starts from the first photo for a cursor that is not a number", () => {
    expect(photoPage("abc").items[0].id).toBe("photo-1");
    expect(photoPage("-5").items[0].id).toBe("photo-1");
  });

  it("repeats three pictures, so the sample stays light", () => {
    const sources = new Set(photoPage(null).items.map((photo) => photo.src));
    expect(sources.size).toBe(3);
  });
});
