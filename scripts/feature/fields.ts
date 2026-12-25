/** What someone types after the name of a feature: `number:text amount:money? status:open|paid`. */
export type FieldType = "text" | "long" | "whole" | "money" | "day" | "yesno" | "choice";

export interface Field {
  name: string;
  /** "dueDate" becomes "Due date". */
  label: string;
  /** "dueDate" becomes "DueDate". */
  pascal: string;
  type: FieldType;
  optional: boolean;
  /** Only for a choice. The first is the start value. */
  choices: string[];
}

export interface Names {
  /** purchase-order */
  slug: string;
  /** purchase-orders */
  slugs: string;
  /** purchaseOrder */
  camel: string;
  /** PurchaseOrder */
  pascal: string;
  /** PurchaseOrders */
  pascals: string;
  /** purchaseOrders */
  camels: string;
  /** PURCHASE_ORDER */
  upper: string;
  /** "purchase order" and "purchase orders", for texts */
  one: string;
  many: string;
  icon: string;
}

const TYPES: FieldType[] = ["text", "long", "whole", "money", "day", "yesno"];
const TAKEN = ["id", "tenantId", "tenant", "createdAt", "updatedAt"];

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const toPascal = (slug: string) => slug.split("-").map(capital).join("");
const toLabel = (name: string) => capital(name.replace(/([A-Z])/g, " $1").toLowerCase());

function toPlural(slug: string) {
  if (/[^aeiou]y$/.test(slug)) return `${slug.slice(0, -1)}ies`;
  return /(s|x|ch|sh)$/.test(slug) ? `${slug}es` : `${slug}s`;
}

export function readNames(slug: string, plural = toPlural(slug), icon = "List"): Names {
  for (const name of [slug, plural]) {
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) throw new Error(`"${name}" is not a name. Use small letters and hyphens, such as purchase-order.`);
  }
  if (slug === plural) throw new Error("One and many have the same name. Give another with plural=...");
  if (!/^[A-Z]\w*$/.test(icon)) throw new Error(`"${icon}" is not an icon. Use a name of https://lucide.dev/icons, such as Receipt.`);
  const pascal = toPascal(slug);
  return {
    slug,
    slugs: plural,
    pascal,
    pascals: toPascal(plural),
    camels: toPascal(plural).charAt(0).toLowerCase() + toPascal(plural).slice(1),
    camel: pascal.charAt(0).toLowerCase() + pascal.slice(1),
    upper: slug.replaceAll("-", "_").toUpperCase(),
    one: slug.replaceAll("-", " "),
    many: plural.replaceAll("-", " "),
    icon,
  };
}

export function readField(text: string): Field {
  const [, name, kind, question] = /^([a-z][A-Za-z0-9]*):([a-z0-9|-]+)(\??)$/.exec(text) ?? [];
  if (!name) throw new Error(`"${text}" is not a field. Write name:type, such as dueDate:day or status:open|paid. A ? at the end makes it optional.`);
  if (TAKEN.includes(name)) throw new Error(`Every table has "${name}" already. Leave it out, or use another name.`);
  const choices = kind.includes("|") ? kind.split("|") : [];
  if (!choices.length && !TYPES.includes(kind as FieldType)) throw new Error(`"${kind}" is not a type. Use ${TYPES.join(", ")}, or choices such as open|paid.`);
  if (choices.some((choice) => !choice) || new Set(choices).size !== choices.length) throw new Error(`"${text}" has an empty or a double choice.`);
  if (question && (choices.length || kind === "yesno")) throw new Error(`"${name}" always has a value, so it cannot be optional.`);
  return { name, label: toLabel(name), pascal: capital(name), type: choices.length ? "choice" : (kind as FieldType), optional: Boolean(question), choices };
}

export function readFields(texts: string[]): Field[] {
  const fields = texts.map(readField);
  if (fields[0]?.type !== "text" || fields[0].optional) throw new Error("The first field is what people call it by, so it must be text: name:text, number:text or title:text.");
  const double = fields.find(({ name }, index) => fields.findIndex((other) => other.name === name) !== index);
  if (double) throw new Error(`There are two fields "${double.name}".`);
  return fields;
}
