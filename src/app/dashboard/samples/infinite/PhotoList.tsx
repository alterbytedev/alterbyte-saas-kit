"use client";

import Image from "next/image";
import { InfiniteList } from "@/components/ui";
import type { Photo } from "./photos";

/** A client component, because `InfiniteList` takes functions and a server page cannot send those. */
export function PhotoList() {
  return (
    <InfiniteList<Photo>
      url="/api/samples/photos"
      label="Photos"
      getKey={(photo) => photo.id}
      empty={<p className="rounded-lg border p-6 text-center text-muted-foreground">No photos yet.</p>}
      renderItem={(photo) => (
        <figure className="overflow-hidden rounded-lg border bg-background">
          <Image src={photo.src} alt="" width={640} height={400} className="aspect-[8/5] w-full object-cover" />
          <figcaption className="px-3 py-2 text-muted-foreground">{photo.title}</figcaption>
        </figure>
      )}
    />
  );
}
