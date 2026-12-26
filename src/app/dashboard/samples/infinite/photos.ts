/**
 * Stands in for a table of photos. The sample repeats three small pictures, so it stays light.
 * The cursor is the position of the next photo. A real list uses a cursor on the row id, see `listActivity`.
 */
export const PHOTO_COUNT = 240;
export const PHOTO_PAGE = 24;

const PICTURES = ["/samples/photo-1.svg", "/samples/photo-2.svg", "/samples/photo-3.svg"] as const;

export interface Photo {
  id: string;
  title: string;
  src: string;
}

export function photoPage(cursor: string | null, take = PHOTO_PAGE): { items: Photo[]; next: string | null } {
  const parsed = cursor && /^\d+$/.test(cursor) ? Number(cursor) : 0;
  const start = Math.min(parsed, PHOTO_COUNT);
  const end = Math.min(start + take, PHOTO_COUNT);
  const items = Array.from({ length: end - start }, (_, offset) => {
    const index = start + offset;
    return { id: `photo-${index + 1}`, title: `Photo ${index + 1}`, src: PICTURES[index % PICTURES.length] };
  });
  return { items, next: end < PHOTO_COUNT ? String(end) : null };
}
