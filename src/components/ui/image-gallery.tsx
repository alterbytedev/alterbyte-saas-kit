"use client";

import { useState, type KeyboardEvent } from "react";
import Image, { type StaticImageData } from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";
import { Modal } from "./modal";

export interface GalleryImage {
  src: string | StaticImageData;
  /** What the picture shows. Also the text below the large one. */
  alt: string;
}

/** Small pictures that open large, with arrows and arrow keys to the next one. */
export function ImageGallery({ label, images }: { label: string; images: GalleryImage[] }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const current = images[Math.min(index, images.length - 1)];
  const move = (by: number) => setIndex((index + by + images.length) % images.length);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  }

  if (!current) return null;
  return (
    <>
      <ul aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {images.map(({ src, alt }, position) => (
          <li key={position}>
            <button
              type="button"
              aria-label={`Open ${alt}`}
              onClick={() => {
                setIndex(position);
                setOpen(true);
              }}
              className="relative block aspect-4/3 w-full cursor-zoom-in overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Image src={src} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <Modal open={open} onOpenChange={setOpen} title={label} side="full">
        <figure onKeyDown={onKeyDown} className="flex h-[calc(100dvh-6rem)] flex-col gap-3">
          <div className="relative min-h-0 flex-1">
            <Image src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" />
          </div>
          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" size="icon" aria-label="Previous picture" onClick={() => move(-1)}><ChevronLeft /></Button>
            <figcaption className="min-w-0 text-center" aria-live="polite">
              {current.alt}
              <span className="block text-xs text-muted-foreground tabular-nums">{index + 1} of {images.length}</span>
            </figcaption>
            <Button variant="outline" size="icon" aria-label="Next picture" onClick={() => move(1)}><ChevronRight /></Button>
          </div>
        </figure>
      </Modal>
    </>
  );
}
