"use client";

import { useEffect, useState } from "react";

/** An address for `<img>` or a download, also for a file that is only in the browser. */
export function useFileUrl(src: string | Blob): string | undefined {
  const [made, setMade] = useState<{ src: Blob; url: string }>();
  useEffect(() => {
    if (typeof src === "string") return;
    const url = URL.createObjectURL(src);
    // Not at once: React would draw the page twice for nothing.
    const timer = setTimeout(() => setMade({ src, url }));
    return () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
    };
  }, [src]);
  return typeof src === "string" ? src : made?.src === src ? made.url : undefined;
}

/** The text of a file. `cut` is true when it was longer than `max` bytes. */
export function useFileText(src: string | Blob, max: number) {
  const [state, setState] = useState<{ src: string | Blob; text?: string; cut?: boolean; failed?: boolean }>();
  useEffect(() => {
    const controller = new AbortController();
    const read = async () => {
      const blob = typeof src === "string" ? await fetchFile(src, controller.signal) : src;
      return { text: await blob.slice(0, max).text(), cut: blob.size > max };
    };
    read().then(
      (result) => !controller.signal.aborted && setState({ src, ...result }),
      () => !controller.signal.aborted && setState({ src, failed: true })
    );
    return () => controller.abort();
  }, [src, max]);
  return state?.src === src ? state : undefined;
}

async function fetchFile(url: string, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Answer ${response.status}`);
  return response.blob();
}
