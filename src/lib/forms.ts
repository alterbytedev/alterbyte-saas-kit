import type { z } from "zod";

/** The message to show at a field, by the name of the field. */
export type FieldErrors = Record<string, string>;

/** What a server action answers. `Form` shows the errors by itself. */
export type ActionResult<T = unknown> = {
  success?: boolean;
  error?: string;
  fieldErrors?: FieldErrors;
  data?: T;
} | void;

type ParsedForm<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors: FieldErrors };

/** The type below `.optional()`, `.default()` and the like. */
function unwrap(type: z.core.$ZodType): z.core.$ZodType {
  const def = type._zod.def as { innerType?: z.core.$ZodType; in?: z.core.$ZodType };
  const inner = def.innerType ?? def.in;
  return inner ? unwrap(inner) : type;
}

/** Forms only send text and files. Turns one value into what the schema expects. */
function convert(value: FormDataEntryValue | null, type: string, optional: boolean): unknown {
  if (type === "boolean") return value === "on" || value === "true";
  if (value === null) return undefined;
  // A file field without a choice sends an empty file.
  if (typeof value !== "string") return value.size === 0 && value.name === "" ? undefined : value;
  if (type === "number") return value.trim() === "" ? undefined : Number(value);
  if (type === "date") return value === "" ? undefined : new Date(value);
  // Left empty is the same as not filled in.
  return value === "" && optional ? undefined : value;
}

/**
 * Reads a form with a Zod schema. `Form` calls this in the browser and the
 * server action calls it again, so both follow the same rules.
 *
 * Numbers, dates, checkboxes (`z.boolean()`) and several values with one name
 * (`z.array()`) are converted. An empty optional field becomes `undefined`.
 */
export function parseForm<S extends z.ZodObject>(schema: S, form: FormData): ParsedForm<z.output<S>> {
  const input: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(schema.shape)) {
    const type = unwrap(field);
    if (type._zod.def.type === "array") {
      const { element } = type._zod.def as unknown as { element: z.core.$ZodType };
      input[name] = form.getAll(name).map((value) => convert(value, unwrap(element)._zod.def.type, false));
    } else {
      input[name] = convert(form.get(name), type._zod.def.type, field._zod.optin !== undefined);
    }
  }

  const parsed = schema.safeParse(input);
  if (parsed.success) return { success: true, data: parsed.data };

  const fieldErrors: FieldErrors = {};
  for (const { path, message } of parsed.error.issues) {
    if (path.length > 0) fieldErrors[String(path[0])] ??= message;
  }
  return { success: false, error: parsed.error.issues[0].message, fieldErrors };
}

/** Answer of a server action for a problem with one field, such as an email that is taken. */
export function fieldError(name: string, message: string) {
  return { error: message, fieldErrors: { [name]: message } };
}
