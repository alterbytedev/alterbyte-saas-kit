import type { UploadOptions } from "@/lib/upload";

export interface PictureHandlers {
  /** Saves a picture and gives its address in the storage. `uploadFile` helps. */
  onImageUpload?: (file: File, options: UploadOptions) => Promise<string>;
  /**
   * Copies a picture of another website into the storage and gives its new
   * address. On the server, with `fetchPicture`: a browser may not read it.
   */
  onImageImport?: (address: string, options: UploadOptions) => Promise<string>;
}

export type PictureState =
  | { status: "loading"; percent?: number }
  | { status: "failed"; reason: string; canRetry: boolean }
  | { status: "done"; src: string };

const AT_ONCE = 3;
const PER_PASTE = 20;
const GONE: PictureState = { status: "failed", reason: "This picture is not here any more", canRetry: false };

/** `data:image/png;base64,…`, a picture that is written out in the text. */
function readDataUrl(address: string): File | undefined {
  const [, type, data] = /^data:(image\/[\w.+-]+);base64,([\s\S]+)$/.exec(address) ?? [];
  if (!type) return undefined;
  try {
    return new File([Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0))], `picture.${type.slice(6)}`, { type });
  } catch {
    return undefined;
  }
}

/**
 * Brings the pictures of one editor in, a few at a time, while the text can be
 * edited. The document only holds the id of a picture that is on its way.
 */
export class PictureLoader {
  handlers: PictureHandlers = {};
  private states = new Map<string, PictureState>();
  private sources = new Map<string, File | string>();
  private waiting: string[] = [];
  private running = new Map<string, AbortController>();
  private listeners = new Set<() => void>();
  private taken = 0;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  getState = (id: string) => this.states.get(id) ?? GONE;

  setHandlers(handlers: PictureHandlers) {
    this.handlers = handlers;
  }

  /** Call before each paste or drop. */
  startPaste() {
    this.taken = 0;
  }

  /** A picture that is in the storage already, such as one that is copied inside the text. */
  isKnown(src: string) {
    return [...this.states.values()].some((state) => state.status === "done" && state.src === src);
  }

  addKnown(src: string): string {
    const id = crypto.randomUUID();
    this.states.set(id, { status: "done", src });
    return id;
  }

  /** From the computer, or an address in pasted text. */
  add(source: File | string): string {
    const id = crypto.randomUUID();
    const file = typeof source === "string" && source.startsWith("data:") ? readDataUrl(source) : undefined;
    this.sources.set(id, file ?? source);
    this.taken++;
    if (typeof source === "string" && !file && !/^https?:\/\//i.test(source)) {
      const reason = source.startsWith("file:")
        ? "Word did not pass this picture on. Copy it alone, or choose the file"
        : "This picture could not be copied. Choose the file instead";
      this.set(id, { status: "failed", reason, canRetry: false });
    } else if (this.taken > PER_PASTE) {
      this.set(id, { status: "failed", reason: `Only ${PER_PASTE} pictures come in at once`, canRetry: true });
    } else this.start(id);
    return id;
  }

  retry(id: string, file?: File) {
    if (file) this.sources.set(id, file);
    this.start(id);
  }

  /** When the editor closes. */
  stop() {
    this.waiting = [];
    this.running.forEach((controller) => controller.abort());
  }

  private set(id: string, state: PictureState) {
    this.states.set(id, state);
    this.listeners.forEach((listener) => listener());
  }

  private start(id: string) {
    this.set(id, { status: "loading" });
    this.waiting.push(id);
    this.next();
  }

  private next() {
    while (this.running.size < AT_ONCE && this.waiting.length > 0) void this.load(this.waiting.shift()!);
  }

  private async load(id: string) {
    const source = this.sources.get(id);
    const controller = new AbortController();
    this.running.set(id, controller);
    const options = { signal: controller.signal, onProgress: (percent: number) => this.set(id, { status: "loading", percent }) };
    const { onImageUpload, onImageImport } = this.handlers;
    try {
      const src =
        source instanceof File
          ? await onImageUpload?.(source, options)
          // Most websites have both, and only this one is safe to use.
          : await onImageImport?.(source!.replace(/^http:/i, "https:"), options);
      if (!src) throw new Error("Pictures from other websites cannot be added here. Choose the file instead");
      this.set(id, { status: "done", src });
    } catch (error) {
      const reason = error instanceof Error && error.message ? error.message : "The picture did not come in";
      if (!controller.signal.aborted) this.set(id, { status: "failed", reason, canRetry: true });
    } finally {
      this.running.delete(id);
      this.next();
    }
  }
}
