import { agreement, handover, photos, stock } from "../files/sample-files";

export interface Entry {
  id: string;
  name: string;
  /** Id of the folder it is in. Nothing for the first level. */
  folder?: string;
  changed: Date;
  by: string;
  /** Only files have these two. */
  src?: string | Blob;
  size?: number;
}

const on = (day: string) => new Date(`2027-01-${day}T09:00:00Z`);

export const initial: Entry[] = [
  { id: "contracts", name: "Contracts", changed: on("14"), by: "Amara Okafor" },
  { id: "photos", name: "Photos", changed: on("11"), by: "Daniel Reyes" },
  { id: "f1", name: "stock.csv", changed: on("15"), by: "Ingrid Solberg", src: stock, size: 249 },
  { id: "f2", name: "handover.txt", changed: on("14"), by: "Kenji Mori", src: handover, size: 298 },
  { id: "f3", name: "agreement.pdf", folder: "contracts", changed: on("14"), by: "Amara Okafor", src: agreement, size: 2_900 },
  ...photos.map((photo, index) => ({
    id: `p${index}`,
    name: `${photo.alt.toLowerCase().replaceAll(" ", "-")}.svg`,
    folder: "photos",
    changed: on("11"),
    by: "Daniel Reyes",
    src: photo.src.src as string,
    size: 3_400,
  })),
];
