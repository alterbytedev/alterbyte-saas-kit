"use client";

import { useState } from "react";
import { FileUpload, FileViewer, ImageGallery, SegmentedControl } from "@/components/ui";
import { uploadFile } from "@/lib/upload";
import { agreement, handover, photos, stock } from "./sample-files";

interface Uploaded {
  name: string;
  type: string;
  size: number;
}

export function UploadDemo() {
  const [uploaded, setUploaded] = useState<Uploaded[]>([]);
  return (
    <>
      <FileUpload<Uploaded>
        id="sample-upload"
        hint="PDF, PNG, JPG, WebP or CSV"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.csv"
        maxSize={4_000_000}
        maxFiles={5}
        upload={(file, options) => uploadFile("/api/samples/upload", file, options)}
        onChange={setUploaded}
      />
      <p className="mt-3 text-muted-foreground">
        {uploaded.length === 0
          ? "The server checks each file and then forgets it."
          : `The server accepted ${uploaded.map(({ name, type }) => `${name} (${type})`).join(", ")}.`}
      </p>
    </>
  );
}

const files = {
  pdf: { label: "PDF", name: "agreement.pdf", src: agreement },
  image: { label: "Picture", name: "warehouse.svg", src: photos[0].src.src as string },
  csv: { label: "CSV", name: "stock.csv", src: stock },
  text: { label: "Text", name: "handover.txt", src: handover },
  other: { label: "Other", name: "drawing.dwg", src: handover },
};

export function ViewerDemo() {
  const [shown, setShown] = useState<keyof typeof files>("pdf");
  return (
    <div className="space-y-3">
      <SegmentedControl
        label="File to show"
        value={shown}
        onValueChange={setShown}
        options={(Object.keys(files) as (keyof typeof files)[]).map((value) => ({ value, label: files[value].label }))}
      />
      <FileViewer className="h-144" name={files[shown].name} src={files[shown].src} />
    </div>
  );
}

export function GalleryDemo() {
  return <ImageGallery label="Locations" images={photos} />;
}
