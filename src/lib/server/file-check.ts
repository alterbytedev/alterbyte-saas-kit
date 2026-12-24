import "server-only";

const startsWith = (bytes: Uint8Array, text: string, at = 0) =>
  [...text].every((char, index) => bytes[at + index] === char.charCodeAt(0));

function isText(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

/** What the first bytes say. The name and type that a browser sends can be anything. */
const TYPES = {
  "application/pdf": (bytes: Uint8Array) => startsWith(bytes, "%PDF-"),
  "image/png": (bytes: Uint8Array) => startsWith(bytes, "\x89PNG"),
  "image/jpeg": (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  "image/webp": (bytes: Uint8Array) => startsWith(bytes, "RIFF") && startsWith(bytes, "WEBP", 8),
  "image/gif": (bytes: Uint8Array) => startsWith(bytes, "GIF8"),
  "image/avif": (bytes: Uint8Array) => startsWith(bytes, "ftypavif", 4) || startsWith(bytes, "ftypavis", 4),
  // Text has no mark at the start, so here the name has to agree.
  "text/csv": (bytes: Uint8Array, name: string) => /\.csv$/i.test(name) && isText(bytes),
} as const;

export type UploadType = keyof typeof TYPES;

/** Pictures that every browser shows. SVG is not one of them, because it can hold scripts. */
export const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"] as const satisfies UploadType[];

/** The real type, or nothing when it is none of these. */
export const detectType = <T extends UploadType>(bytes: Uint8Array, types: readonly T[], name = ""): T | undefined =>
  types.find((type) => TYPES[type](bytes, name));

type Checked =
  | { ok: true; bytes: Uint8Array; type: UploadType; name: string }
  | { ok: false; status: 400 | 413 | 415; error: string };

/**
 * Reads the field `file` of an upload and checks its size and real type. Save it
 * with the `type` from here, under a key you make yourself: `name` is only for
 * showing. SVG and HTML are not in the list, because they can hold scripts.
 */
export async function readUpload(
  request: Request,
  { maxSize, types }: { maxSize: number; types: readonly UploadType[] }
): Promise<Checked> {
  const tooLarge: Checked = { ok: false, status: 413, error: "This file is too large" };
  // Stops a huge body before it is read. The form around the file adds a little.
  if (Number(request.headers.get("content-length")) > maxSize + 10_000) return tooLarge;

  const file = await request.formData().then((form) => form.get("file"), () => null);
  if (!(file instanceof File) || file.size === 0) return { ok: false, status: 400, error: "Choose a file" };
  if (file.size > maxSize) return tooLarge;

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectType(bytes, types, file.name);
  if (!type) return { ok: false, status: 415, error: "This kind of file is not allowed" };
  return { ok: true, bytes, type, name: file.name.slice(0, 200) };
}
