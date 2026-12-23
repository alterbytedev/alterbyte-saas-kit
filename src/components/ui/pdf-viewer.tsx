"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist/legacy/build/pdf.mjs";
import { useElementWidth } from "@/hooks/use-element-width";
import { reportBrowserError } from "@/lib/browser-errors";
import { Button } from "./button";
import { Callout } from "./callout";
import { Spinner } from "./spinner";
import { ViewerBar, ZoomButtons } from "./viewer-bar";

/** Loaded with the first PDF only. The "legacy" build is the one that older phones understand. */
async function openPdf(src: string | Blob) {
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const source = typeof src === "string" ? { url: src } : { data: await src.arrayBuffer() };
  // WebAssembly would need an exception in the Content-Security-Policy.
  return pdf.getDocument({ ...source, useWasm: false });
}

interface PdfViewerProps {
  src: string | Blob;
  name: string;
}

/** One page at a time, as wide as its box until someone zooms. Used through `FileViewer`. */
export function PdfViewer({ src, name }: PdfViewerProps) {
  const [box, width] = useElementWidth<HTMLDivElement>(0);
  const sheet = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [error, setError] = useState<string>();
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [text, setText] = useState("");

  useEffect(() => {
    let closed = false;
    const opening = openPdf(src);
    opening
      .then((task) => task.promise)
      .then(
        (document) => !closed && setPdf(document),
        (reason: Error) => {
          if (closed) return;
          if (reason.name === "PasswordException") return setError("This PDF has a password. Download it to open it.");
          if (reason.name !== "InvalidPDFException") reportBrowserError(reason);
          setError("This PDF cannot be shown. Download it to open it.");
        }
      );
    return () => {
      closed = true;
      opening.then((task) => task.destroy()).catch(() => {});
    };
  }, [src]);

  useEffect(() => {
    if (!pdf || width === 0) return;
    let left = false;
    let task: RenderTask | undefined;
    void (async () => {
      const current = await pdf.getPage(page);
      const fit = width / current.getViewport({ scale: 1 }).width;
      // Sharp on phones, without a canvas that is too large for them.
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = current.getViewport({ scale: fit * zoom * density });
      // Drawn next to the page on screen and then swapped, so nothing flashes.
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${viewport.width / density}px`;
      if (left) return;
      task = current.render({ canvas, viewport });
      await task.promise;
      sheet.current?.replaceChildren(canvas);
      const { items } = await current.getTextContent();
      if (!left) setText(items.map((item) => ("str" in item ? item.str : "")).join(" "));
    })().catch((reason: Error) => {
      if (!left && reason.name !== "RenderingCancelledException") reportBrowserError(reason);
    });
    return () => {
      left = true;
      task?.cancel();
    };
  }, [pdf, page, width, zoom]);

  if (error) return <div className="p-4"><Callout variant="destructive">{error}</Callout></div>;

  const pages = pdf?.numPages ?? 0;
  return (
    <>
      <ViewerBar>
        <Button variant="ghost" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          <ChevronLeft />
        </Button>
        <span className="text-muted-foreground tabular-nums" aria-live="polite">
          {pages > 0 ? `Page ${page} of ${pages}` : "Opening"}
        </span>
        <Button variant="ghost" size="icon" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}>
          <ChevronRight />
        </Button>
        <ZoomButtons zoom={zoom} onZoom={setZoom} />
      </ViewerBar>
      <div ref={box} tabIndex={0} role="group" aria-label={name} className="relative min-h-0 flex-1 overflow-auto bg-muted p-4 outline-none [scrollbar-gutter:stable] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        {!pdf && <div className="flex justify-center py-10"><Spinner /></div>}
        <div ref={sheet} aria-hidden="true" className="mx-auto w-fit bg-background shadow-sm" />
        {/* The page is a picture. This is its text for screen readers. */}
        <p className="sr-only">{text}</p>
      </div>
    </>
  );
}
