import office from "../cards/office.svg";
import port from "../cards/port.svg";
import warehouse from "../cards/warehouse.svg";

/** Files that ship with the samples. In your feature the address is a route that checks access. */
export const agreement = new URL("./agreement.pdf", import.meta.url).toString();
export const stock = new URL("./stock.csv", import.meta.url).toString();
export const handover = new URL("./handover.txt", import.meta.url).toString();

export const photos = [
  { src: warehouse, alt: "Warehouse in Rotterdam" },
  { src: port, alt: "Port at the river" },
  { src: office, alt: "Office in Hamburg" },
];
