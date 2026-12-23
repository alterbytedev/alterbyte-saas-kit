"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Download } from "lucide-react";
import { useFileText, useFileUrl } from "@/hooks/use-file";
import { parseCsv } from "@/lib/csv";
import { getFileKind } from "@/lib/files";
import { cn } from "@/lib/utils";
import { Callout } from "./callout";
import { FileIcon } from "./file-icon";
import { Spinner } from "./spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";
import { ViewerBar, ZoomButtons } from "./viewer-bar";

const PdfViewer = dynamic(() => import("./pdf-viewer").then((file) => file.PdfViewer), { ssr: false, loading: () => <Waiting /> });

const MAX_TEXT = 200_000;
const MAX_ROWS = 200;

interface FileViewerProps {
  /** Address on this site, or a file the person just chose. For a private file: a route that checks access. */
  src: string | Blob;
  name: string;
  /** Such as "application/pdf". Leave out to go by the name. */
  type?: string;
  /** Give it a height: "h-128". */
  className?: string;
}

/** Shows a picture, PDF, CSV or text file inside the page. Offers a download for anything else. */
export function FileViewer({ src, name, type, className }: FileViewerProps) {
  const kind = getFileKind(name, type);
  // A new file starts again at page 1 and without zoom.
  const file = { key: `${name}-${typeof src === "string" ? src : src.size}`, src, name };
  return (
    <div className={cn("flex min-w-0 flex-col overflow-hidden rounded-lg border border-border", className)}>
      {kind === "pdf" && <PdfViewer {...file} key={file.key} />}
      {kind === "image" && <ImageView {...file} key={file.key} />}
      {(kind === "csv" || kind === "text") && <TextView {...file} key={file.key} isTable={kind === "csv"} />}
      {kind === "other" && <NoPreview {...file} key={file.key} />}
    </div>
  );
}

function Waiting() {
  return <div className="flex flex-1 items-center justify-center py-10"><Spinner /></div>;
}

function ImageView({ src, name }: { src: string | Blob; name: string }) {
  const url = useFileUrl(src);
  const [zoom, setZoom] = useState(1);
  if (!url) return <Waiting />;
  return (
    <>
      <ViewerBar><ZoomButtons zoom={zoom} onZoom={setZoom} /></ViewerBar>
      <div tabIndex={0} role="group" aria-label={name} className="min-h-0 flex-1 overflow-auto bg-muted p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        {/* The size is not known here, so the picture brings its own. */}
        <Image
          src={url}
          alt={name}
          width={0}
          height={0}
          unoptimized
          className={cn("mx-auto h-auto", zoom === 1 ? "max-h-full w-auto max-w-full" : "max-w-none")}
          style={zoom === 1 ? undefined : { width: `${zoom * 100}%` }}
        />
      </div>
    </>
  );
}

function TextView({ src, isTable }: { src: string | Blob; isTable: boolean }) {
  const file = useFileText(src, MAX_TEXT);
  if (!file) return <Waiting />;
  if (file.failed || file.text === undefined) {
    return <div className="p-4"><Callout variant="destructive">This file could not be read. Try again.</Callout></div>;
  }
  const rows = isTable ? parseCsv(file.text, MAX_ROWS + 1) : [];
  const [header = [], ...body] = rows;
  const isCut = file.cut || rows.length > MAX_ROWS;
  return (
    <>
      <div tabIndex={0} role="group" aria-label="Content of the file" className="min-h-0 flex-1 overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        {isTable ? (
          <Table>
            <TableHeader>
              <TableRow>{header.map((title, index) => <TableHead key={index}>{title}</TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>
              {body.map((row, index) => (
                <TableRow key={index}>{header.map((_, column) => <TableCell key={column}>{row[column]}</TableCell>)}</TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <pre className="p-4 font-mono text-xs whitespace-pre-wrap wrap-anywhere">{file.text}</pre>
        )}
      </div>
      {isCut && <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">Only the first part is shown. Download the file for the rest.</p>}
    </>
  );
}

function NoPreview({ src, name }: { src: string | Blob; name: string }) {
  const url = useFileUrl(src);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
      <FileIcon name={name} className="size-6" />
      <p className="text-muted-foreground">This kind of file has no preview.</p>
      <a href={url} download={name} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
        <Download className="size-4" aria-hidden="true" /> Download {name}
      </a>
    </div>
  );
}
