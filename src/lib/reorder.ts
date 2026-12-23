/** A place between other items: in which list, and after how many of them. */
export interface Place {
  list: string;
  index: number;
}

/** The place of an item without the one that is on its way. `movingAt` is -1 when that one is in another list. */
export const placeWithout = (index: number, movingAt: number) => (movingAt >= 0 && movingAt < index ? index - 1 : index);

interface Access<T> {
  getId: (item: T) => string;
  getList: (item: T) => string;
  /** The item as it is in another list, such as `{ ...task, status: list }`. */
  withList: (item: T, list: string) => T;
}

/** The items after one was dropped somewhere else. For the state of a `Board`. */
export function moveItem<T>(items: T[], id: string, to: Place, { getId, getList, withList }: Access<T>): T[] {
  const moved = items.find((item) => getId(item) === id);
  if (!moved) return items;
  const rest = items.filter((item) => item !== moved);
  const neighbour = rest.filter((item) => getList(item) === to.list)[to.index];
  const position = neighbour ? rest.indexOf(neighbour) : rest.length;
  return [...rest.slice(0, position), withList(moved, to.list), ...rest.slice(position)];
}
